import React, { createContext, useCallback, useContext, useState } from 'react';

import { useApiQuery } from '../query/hooks';
import { hideApiItem } from '../query/queryClient';
import { useUser } from './UserContext';

const MessageContext = createContext<any>(null);

/**
 * 메시지(알림) 목록 (react-query + SQLite 캐시 → 오프라인에서도 표시)
 * 상세는 MessageDetailScreen 에서 useApiQuery(`/messages/${id}`) 로 조회
 */
export const MessageProvider = ({ children }) => {
  const { isLoggedIn } = useUser();
  const [refreshing, setRefreshing] = useState(false);

  const query = useApiQuery('/messages', { enabled: isLoggedIn });
  const { refetch } = query;

  const messages = query.data?.message_list ?? [];
  const total = query.data?.total ?? messages.length;

  const fetchMessages = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const refreshMessages = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  // 메시지 삭제 (목록에서 바로 제거, 오프라인이면 연결 후 서버 반영)
  const handleDeleteMessage = useCallback(async messageId => {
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

  return (
    <MessageContext.Provider
      value={{
        messages,
        total,
        loading: query.isLoading,
        refreshing,
        fetchMessages,
        refreshMessages,
        handleDeleteMessage,
      }}
    >
      {children}
    </MessageContext.Provider>
  );
};

export const useMessageContext = () => {
  const context = useContext(MessageContext);

  if (!context) {
    throw new Error('useMessageContext must be used within MessageProvider');
  }

  return context;
};
