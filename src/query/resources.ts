import { useCallback, useState } from 'react';

import { useUser } from '../contexts/UserContext';
import { useApiQuery } from './hooks';
import { hideApiItem } from './queryClient';

/**
 * 목록 조회 공통 훅
 * - react-query 캐시를 공유하므로 여러 화면에서 호출해도 요청은 한 번
 * - SQLite 에 저장되어 오프라인에서도 표시
 */
const useApiList = (url: string, listKey: string) => {
  const { isLoggedIn } = useUser();
  const [refreshing, setRefreshing] = useState(false);

  const query = useApiQuery(url, { enabled: isLoggedIn });
  const { refetch } = query;

  const items = query.data?.[listKey] ?? [];
  const total = query.data?.total ?? items.length;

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

  return { items, total, loading: query.isLoading, refreshing, fetchItems, refreshItems };
};

/** 메시지(알림) 목록 — 상세는 MessageDetailScreen 에서 `/messages/${id}` 조회 */
export const useMessages = () => {
  const { items, total, loading, refreshing, fetchItems, refreshItems } =
    useApiList('/messages', 'message_list');

  // 메시지 삭제 (목록에서 바로 제거, 오프라인이면 연결 후 서버 반영)
  const handleDeleteMessage = useCallback(async (messageId: string | number) => {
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
    refreshing,
    fetchMessages: fetchItems,
    refreshMessages: refreshItems,
    handleDeleteMessage,
  };
};

/** 공지사항 목록 — 상세는 NoticeDetailScreen 에서 `/notices/${id}` 조회 */
export const useNotices = () => {
  const { items, total, loading, refreshing, fetchItems, refreshItems } =
    useApiList('/notices', 'notice_list');

  return {
    notices: items,
    total,
    loading,
    refreshing,
    fetchNotices: fetchItems,
    refreshNotices: refreshItems,
  };
};

/** 강사 목록 */
export const useTrainers = () => {
  const { items, loading, refreshing, fetchItems, refreshItems } =
    useApiList('/trainers', 'trainer_list');

  return {
    trainers: items,
    loading,
    refreshing,
    fetchTrainers: fetchItems,
    refreshTrainers: refreshItems,
  };
};

/** 휴회 목록 — 상세는 StopDetailScreen 에서 `/stops/${id}` 조회 */
export const useStops = () => {
  const { items, total, loading, refreshing, fetchItems, refreshItems } =
    useApiList('/stops', 'stop_list');

  return {
    stops: items,
    total,
    loading,
    refreshing,
    fetchStops: fetchItems,
    refreshStops: refreshItems,
  };
};

/** 상담 목록 — 상세는 CounselDetailScreen 에서 `/counsels/${id}` 조회 */
export const useCounsels = () => {
  const { items, total, loading, refreshing, fetchItems, refreshItems } =
    useApiList('/counsels', 'counsel_list');

  return {
    counsels: items,
    total,
    loading,
    refreshing,
    fetchCounsels: fetchItems,
    refreshCounsels: refreshItems,
  };
};
