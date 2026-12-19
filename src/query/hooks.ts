import { useSyncExternalStore } from 'react';
import { onlineManager, useQuery, UseQueryOptions } from '@tanstack/react-query';
import { apiKey } from './queryClient';

type ApiQueryOptions<T> = Omit<UseQueryOptions<T, Error, T>, 'queryKey' | 'queryFn'>;

/**
 * GET API 조회 (캐시 우선 표시 + 서버 갱신 + 오프라인 SQLite 복원)
 * url 이 null 이면 조회하지 않음
 */
export const useApiQuery = <T = any>(
  url: string | null | undefined,
  options: ApiQueryOptions<T> = {},
) =>
  useQuery<T, Error, T>({
    ...options,
    queryKey: url ? apiKey(url) : ['api', '__disabled__'],
    enabled: !!url && (options.enabled ?? true),
  });

const subscribeOnline = (onChange: () => void) => onlineManager.subscribe(onChange);
const getIsOnline = () => onlineManager.isOnline();

export const useIsOnline = () => useSyncExternalStore(subscribeOnline, getIsOnline);

/**
 * 오프라인이고 저장된 데이터도 없어서 보여줄 수 없는 상태인지
 * (실제로 목록이 비어 있는 경우와 구분하기 위함)
 */
export const useOfflineNoData = (query: { data: unknown; isLoading: boolean }) => {
  const isOnline = useIsOnline();
  return !isOnline && !query.isLoading && query.data === undefined;
};
