import { useCallback, useMemo, useState } from 'react';

import { useUser } from '../contexts/UserContext';
import { useApiQuery, useOfflineNoData } from './hooks';
import { hideApiItem } from './queryClient';
import { ensureOnline } from '../utils/offline';

type ListParams = Record<string, string | number | boolean>;

// 데이터가 없을 때 매번 새 배열을 만들지 않도록 공유 (useMemo 의존성 유지)
const EMPTY_LIST: any[] = [];

const withParams = (path: string, params: ListParams = {}) => {
  const query = Object.keys(params)
    .map(key => `${key}=${encodeURIComponent(params[key])}`)
    .join('&');
  return query ? `${path}?${query}` : path;
};

// 회원카드용 전체 수강 (지난 수강 포함)
const ALL_ENROLLS_URL = '/enrolls?primary_only=false&current_only=false';

/** 로그인 시 미리 받아둘 목록 (아래 훅들의 조회 URL 과 동일해야 함) */
export const PREFETCH_LIST_URLS = [
  '/messages',
  '/notices',
  '/trainers',
  ALL_ENROLLS_URL,
  '/rents',
  '/stops',
  '/counsels',
];

/**
 * 목록 조회 공통 훅
 * - react-query 캐시를 공유하므로 여러 화면에서 호출해도 요청은 한 번
 * - SQLite 에 저장되어 오프라인에서도 표시
 * - 로그인 상태에서만 조회, url 이 null 이면 조회하지 않음
 */
const useApiList = (url: string | null, listKey: string) => {
  const { isLoggedIn } = useUser();
  const [refreshing, setRefreshing] = useState(false);

  const query = useApiQuery(url, { enabled: isLoggedIn });
  const { refetch } = query;

  const items: any[] = query.data?.[listKey] ?? EMPTY_LIST;
  const total: number = query.data?.total ?? items.length;
  // 오프라인이고 저장된 데이터도 없음 (빈 목록과 구분)
  const offlineNoData = useOfflineNoData(query);
  // 조회 실패 + 보여줄 데이터도 없음
  const failed = query.isError && query.data === undefined;

  const fetchItems = useCallback(async () => {
    await refetch();
  }, [refetch]);

  // 당겨서 새로고침
  const refreshItems = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  return {
    items,
    total,
    loading: query.isLoading,
    offlineNoData,
    failed,
    hasData: query.data !== undefined,
    refreshing,
    fetchItems,
    refreshItems,
  };
};

/** 메시지(알림) 목록 — 상세는 MessageDetailScreen 에서 `/messages/${id}` 조회 */
export const useMessages = () => {
  const { items, total, loading, offlineNoData, refreshing, fetchItems, refreshItems } =
    useApiList('/messages', 'message_list');

  // 메시지 삭제 (목록에서 바로 제거, 오프라인이면 안내만)
  const handleDeleteMessage = useCallback(async (messageId: string | number) => {
    if (!ensureOnline()) return false;
    try {
      await hideApiItem({
        listUrl: '/messages',
        listKey: 'message_list',
        id: messageId,
        hideUrl: `/messages/hide/${messageId}`,
      });
      return true;
    } catch (error) {
      console.error('Error deleting message:', error);
      return false;
    }
  }, []);

  return {
    messages: items,
    total,
    loading,
    offlineNoData,
    refreshing,
    fetchMessages: fetchItems,
    refreshMessages: refreshItems,
    handleDeleteMessage,
  };
};

/** 공지사항 목록 — 상세는 NoticeDetailScreen 에서 `/notices/${id}` 조회 */
export const useNotices = () => {
  const { items, total, loading, offlineNoData, refreshing, fetchItems, refreshItems } =
    useApiList('/notices', 'notice_list');

  return {
    notices: items,
    total,
    loading,
    offlineNoData,
    refreshing,
    fetchNotices: fetchItems,
    refreshNotices: refreshItems,
  };
};

/** 강사 목록 */
export const useTrainers = () => {
  const { items, loading, offlineNoData, refreshing, fetchItems, refreshItems } =
    useApiList('/trainers', 'trainer_list');

  return {
    trainers: items,
    loading,
    offlineNoData,
    refreshing,
    fetchTrainers: fetchItems,
    refreshTrainers: refreshItems,
  };
};

/** 휴회 목록 — 상세는 StopDetailScreen 에서 `/stops/${id}` 조회 */
export const useStops = () => {
  const { items, total, loading, offlineNoData, refreshing, fetchItems, refreshItems } =
    useApiList('/stops', 'stop_list');

  return {
    stops: items,
    total,
    loading,
    offlineNoData,
    refreshing,
    fetchStops: fetchItems,
    refreshStops: refreshItems,
  };
};

/** 상담 목록 — 상세는 CounselDetailScreen 에서 `/counsels/${id}` 조회 */
export const useCounsels = () => {
  const { items, total, loading, offlineNoData, refreshing, fetchItems, refreshItems } =
    useApiList('/counsels', 'counsel_list');

  return {
    counsels: items,
    total,
    loading,
    offlineNoData,
    refreshing,
    fetchCounsels: fetchItems,
    refreshCounsels: refreshItems,
  };
};

/** 수강 목록 — 기본은 현재 대표 수강, all 이면 지난 수강까지 전체 */
export const useEnrolls = ({ all = false }: { all?: boolean } = {}) => {
  const { items, total, loading, offlineNoData } =
    useApiList(all ? ALL_ENROLLS_URL : '/enrolls', 'enroll_list');

  return { enrolls: items, total, loading, offlineNoData };
};

/** 대여(락커) 목록 */
export const useRents = () => {
  const { items, total, loading, offlineNoData } = useApiList('/rents', 'rent_list');

  return { rents: items, total, loading, offlineNoData };
};

interface PeriodParams {
  year: string | number;
  month: string | number;
  day?: string | number;
}

export const periodUrl = (path: string, period: PeriodParams) =>
  withParams(path, { ...period });

const pad = (value: string | number) => String(value).padStart(2, '0');

/**
 * 월별/일별 목록 공통
 * 일별 데이터가 아직 없으면(오프라인 등) 같은 달 목록에서 해당 날짜만 골라 표시
 */
const usePeriodList = (
  path: string,
  listKey: string,
  dateField: string,
  period: PeriodParams | null,
) => {
  const list = useApiList(period ? periodUrl(path, period) : null, listKey);

  const day = period?.day;
  const monthList = useApiList(
    period && day !== undefined
      ? periodUrl(path, { year: period.year, month: period.month })
      : null,
    listKey,
  );

  const date =
    period && day !== undefined
      ? `${period.year}-${pad(period.month)}-${pad(day)}`
      : null;
  // 월 목록이 일부만 내려온 경우에는 '없음'으로 잘못 보일 수 있어 쓰지 않음
  const canUseMonth =
    !!date &&
    !list.hasData &&
    monthList.hasData &&
    monthList.items.length >= monthList.total;

  const dayItems = useMemo(
    () =>
      canUseMonth
        ? monthList.items.filter(item => item[dateField]?.split('T')[0] === date)
        : EMPTY_LIST,
    [canUseMonth, monthList.items, dateField, date],
  );

  if (!canUseMonth) return list;
  return {
    ...list,
    items: dayItems,
    total: dayItems.length,
    loading: false,
    offlineNoData: false,
    failed: false,
  };
};

/** 출석 목록 (월별/일별) — period 가 null 이면 조회하지 않음 */
export const useEntrances = (period: PeriodParams | null) => {
  const { items, total, loading, offlineNoData, failed } =
    usePeriodList('/entrances', 'entrance_list', 'in_time', period);

  return { entrances: items, total, loading, offlineNoData, failed };
};

/** PT 예약 목록 (월별/일별) — period 가 null 이면 조회하지 않음 */
export const useReservations = (period: PeriodParams | null) => {
  const { items, total, loading, offlineNoData, failed } =
    usePeriodList('/reservations', 'reservation_list', 'start_time', period);

  return { reservations: items, total, loading, offlineNoData, failed };
};

const userWeightUrl = (type: string) =>
  withParams(
    '/user_weights',
    type === 'week' ? { week: 1 } : type === 'month' ? { month: 1 } : {},
  );

export const USER_WEIGHT_URLS = ['day', 'week', 'month'].map(userWeightUrl);

/** 체중 기록 목록 (일/주/월 단위) */
export const useUserWeights = (
  type: string,
  { enabled = true }: { enabled?: boolean } = {},
) => {
  const { items, loading, offlineNoData } =
    useApiList(enabled ? userWeightUrl(type) : null, 'user_weight_list');

  return { userWeights: items, loading, offlineNoData };
};
