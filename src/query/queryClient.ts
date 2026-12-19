import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import {
  QueryClient,
  QueryKey,
  focusManager,
  onlineManager,
} from '@tanstack/react-query';
import {
  experimental_createQueryPersister,
  PersistedClient,
  Persister,
} from '@tanstack/react-query-persist-client';

import { apiRequest, isAuthError } from '../utils/api';
import { dropLegacyTables, sqliteStorage } from '../database/apiCacheDatabase';

const DAY = 24 * 60 * 60 * 1000;

// 저장 데이터 구조가 바뀌면 올려서 기존 캐시 무효화
const CACHE_BUSTER = 'v1';

/* ------------------------------------------------------------------ */
/* 쿼리 키: '/stops/3?year=2026' → ['api', 'stops', '3', { year: '2026' }] */
/* 앞부분이 같으면 함께 invalidate 됨 (예: invalidate('/stops'))           */
/* ------------------------------------------------------------------ */
export const apiKey = (url: string): QueryKey => {
  const [path, queryString] = url.split('?');
  const segments = path.split('/').filter(Boolean);

  if (!queryString) return ['api', ...segments];

  // RN 의 URLSearchParams 는 일부 메서드가 미구현이라 직접 파싱
  const params: Record<string, string> = {};
  queryString.split('&').forEach(pair => {
    if (!pair) return;
    const [key, value = ''] = pair.split('=');
    params[decodeURIComponent(key)] = decodeURIComponent(value);
  });
  return ['api', ...segments, params];
};

export const keyToUrl = (queryKey: QueryKey): string => {
  const parts = queryKey.slice(1);
  const last = parts[parts.length - 1];
  const params =
    last && typeof last === 'object' ? (parts.pop() as Record<string, string>) : null;

  const path = '/' + parts.map(String).join('/');
  if (!params) return path;

  const query = Object.keys(params)
    .sort()
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&');
  return `${path}?${query}`;
};

/* ------------------------------------------------------------------ */
/* 온라인/포커스 상태 연동 (React Native)                                */
/* ------------------------------------------------------------------ */
onlineManager.setEventListener(setOnline =>
  NetInfo.addEventListener(state => {
    setOnline(state.isConnected === true && state.isInternetReachable !== false);
  }),
);

focusManager.setEventListener(handleFocus => {
  const subscription = AppState.addEventListener('change', status => {
    handleFocus(status === 'active');
  });
  return () => subscription.remove();
});

/* ------------------------------------------------------------------ */
/* 쿼리별 SQLite 영구 저장 (오프라인 표시용)                              */
/* ------------------------------------------------------------------ */
export const queryPersister = experimental_createQueryPersister({
  storage: sqliteStorage,
  maxAge: 30 * DAY,
  buster: CACHE_BUSTER,
  prefix: 'rq',
});

/* ------------------------------------------------------------------ */
/* QueryClient                                                         */
/* ------------------------------------------------------------------ */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 오프라인이어도 queryFn(persister) 실행 → SQLite 캐시 복원
      networkMode: 'offlineFirst',
      staleTime: 30 * 1000,
      retry: (failureCount, error) => !isAuthError(error) && failureCount < 2,
      persister: queryPersister.persisterFn,
      queryFn: ({ queryKey }) => apiRequest(keyToUrl(queryKey)),
    },
    mutations: {
      // 새 요청은 sendApi 가 오프라인이면 막음. 이전 버전에서 대기 중이던 요청 전송용
      networkMode: 'online',
    },
  },
});

/* ------------------------------------------------------------------ */
/* 저장 요청(mutation) 공통 정의                                         */
/* 앱 재시작 후에도 대기 중인 요청을 이어서 보내려면                        */
/* mutationFn 이 mutationKey 기본값으로 등록되어 있어야 함                  */
/* ------------------------------------------------------------------ */
export interface ApiMutationVariables {
  url: string;
  method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  // 성공 후 갱신할 조회 URL (앞부분 일치)
  invalidate?: string[];
}

export const API_MUTATION_KEY = ['api'];

queryClient.setMutationDefaults(API_MUTATION_KEY, {
  mutationFn: ({ url, method = 'POST', body }: ApiMutationVariables) =>
    apiRequest(url, { method, body }),
  onSuccess: async (_data, variables: ApiMutationVariables) => {
    await Promise.all(
      (variables.invalidate ?? []).map(url =>
        queryClient.invalidateQueries({ queryKey: apiKey(url) }),
      ),
    );
  },
});

/* ------------------------------------------------------------------ */
/* 대기 중인 저장 요청(mutation) 영구 저장                                */
/* (쿼리는 queryPersister 가 개별 저장하므로 여기서는 mutation 만)         */
/* ------------------------------------------------------------------ */
const MUTATION_STORAGE_KEY = 'rq-mutations';

const createMutationPersister = (): Persister => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: PersistedClient | null = null;

  return {
    persistClient: client => {
      pending = client;
      if (timer) return;
      timer = setTimeout(async () => {
        timer = null;
        const toSave = pending;
        pending = null;
        try {
          await sqliteStorage.setItem(MUTATION_STORAGE_KEY, JSON.stringify(toSave));
        } catch (error) {
          console.error('Persist mutations error:', error);
        }
      }, 1000);
    },
    restoreClient: async () => {
      const stored = await sqliteStorage.getItem(MUTATION_STORAGE_KEY);
      return stored ? (JSON.parse(stored) as PersistedClient) : undefined;
    },
    removeClient: () => sqliteStorage.removeItem(MUTATION_STORAGE_KEY),
  };
};

export const persistOptions = {
  persister: createMutationPersister(),
  maxAge: 7 * DAY,
  buster: CACHE_BUSTER,
  dehydrateOptions: {
    shouldDehydrateQuery: () => false,
  },
};

/* ------------------------------------------------------------------ */
/* 유틸                                                                 */
/* ------------------------------------------------------------------ */

/**
 * 캐시 데이터 직접 수정 + SQLite 저장 (로그인 직후, 낙관적 업데이트 등)
 */
export const setApiData = <T>(url: string, updater: T | ((old: T | undefined) => T)) => {
  const queryKey = apiKey(url);
  queryClient.setQueryData<T>(queryKey, updater as any);
  queryPersister.persistQueryByKey(queryKey, queryClient).catch(error =>
    console.error('Persist query error:', error),
  );
};

export const getApiData = <T>(url: string) =>
  queryClient.getQueryData<T>(apiKey(url));

export const invalidateApi = (...urls: string[]) =>
  Promise.all(
    urls.map(url => queryClient.invalidateQueries({ queryKey: apiKey(url) })),
  );

export class OfflineError extends Error {
  constructor() {
    super('offline');
    this.name = 'OfflineError';
  }
}

/**
 * 저장 요청 전송 (응답까지 기다림, 실패 시 throw)
 * 오프라인이면 대기열에 넣지 않고 OfflineError
 * — 대기 요청은 재전송이 한 번 실패하면 유실되므로 막아둠
 */
export const sendApi = async <T = any>(variables: ApiMutationVariables): Promise<T> => {
  if (!onlineManager.isOnline()) throw new OfflineError();

  const mutation = queryClient.getMutationCache().build(queryClient, {
    mutationKey: API_MUTATION_KEY,
    // 전송 직전에 끊겨도 대기(paused)하지 않고 바로 실패
    networkMode: 'always',
  });

  return (await mutation.execute(variables)) as T;
};

/**
 * 로그아웃 시 캐시/대기 요청/로컬 저장 데이터 모두 삭제
 */
export const clearQueryData = async () => {
  queryClient.clear();
  try {
    await sqliteStorage.clear();
    await dropLegacyTables();
  } catch (error) {
    console.error('Clear query data error:', error);
  }
};

/**
 * 목록에서 항목 숨김(삭제) 공통 처리
 * - 오프라인이면 목록을 건드리지 않고 OfflineError
 * - 목록 캐시에서 즉시 제거 후 서버 요청 전송, 성공 시 목록 갱신
 * - 온라인 요청 실패 시 목록을 서버 기준으로 되돌림
 */
export const hideApiItem = async ({
  listUrl,
  listKey,
  id,
  hideUrl,
}: {
  listUrl: string;
  listKey: string;
  id: string | number;
  hideUrl: string;
}) => {
  if (!onlineManager.isOnline()) throw new OfflineError();

  setApiData(listUrl, (old: any) =>
    old
      ? {
          ...old,
          [listKey]: (old[listKey] ?? []).filter(
            (item: any) => String(item.id) !== String(id),
          ),
          total: Math.max(0, (old.total ?? 1) - 1),
        }
      : old,
  );

  try {
    return await sendApi({ url: hideUrl, invalidate: [listUrl] });
  } catch (error) {
    invalidateApi(listUrl);
    throw error;
  }
};
