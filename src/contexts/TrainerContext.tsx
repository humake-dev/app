import React, { createContext, useCallback, useContext, useState } from 'react';

import { useApiQuery } from '../query/hooks';
import { useUser } from './UserContext';

const TrainerContext = createContext<any>(null);

/**
 * 강사 목록 (react-query + SQLite 캐시 → 오프라인에서도 표시)
 */
export const TrainerProvider = ({ children }) => {
  const { isLoggedIn } = useUser();
  const [refreshing, setRefreshing] = useState(false);

  const query = useApiQuery('/trainers', { enabled: isLoggedIn });
  const { refetch } = query;

  const trainers = query.data?.trainer_list ?? [];

  const fetchTrainers = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const refreshTrainers = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  return (
    <TrainerContext.Provider
      value={{
        trainers,
        loading: query.isLoading,
        refreshing,
        fetchTrainers,
        refreshTrainers,
      }}
    >
      {children}
    </TrainerContext.Provider>
  );
};

export const useTrainerContext = () => {
  const context = useContext(TrainerContext);

  if (!context) {
    throw new Error('useTrainerContext must be used within TrainerProvider');
  }

  return context;
};
