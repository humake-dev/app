import React, { createContext, useCallback, useContext, useState } from 'react';

import { useApiQuery } from '../query/hooks';
import { useUser } from './UserContext';

const NoticeContext = createContext<any>(null);

/**
 * 공지사항 목록 (react-query + SQLite 캐시 → 오프라인에서도 표시)
 * 상세는 NoticeDetailScreen 에서 useApiQuery(`/notices/${id}`) 로 조회
 */
export const NoticeProvider = ({ children }) => {
  const { isLoggedIn } = useUser();
  const [refreshing, setRefreshing] = useState(false);

  const query = useApiQuery('/notices', { enabled: isLoggedIn });
  const { refetch } = query;

  const notices = query.data?.notice_list ?? [];
  const total = query.data?.total ?? notices.length;

  const fetchNotices = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const refreshNotices = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  return (
    <NoticeContext.Provider
      value={{
        notices,
        total,
        loading: query.isLoading,
        refreshing,
        fetchNotices,
        refreshNotices,
      }}
    >
      {children}
    </NoticeContext.Provider>
  );
};

export const useNoticeContext = () => {
  const context = useContext(NoticeContext);

  if (!context) {
    throw new Error('useNoticeContext must be used within NoticeProvider');
  }

  return context;
};
