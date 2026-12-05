
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import NetInfo from '@react-native-community/netinfo';

import { authFetch } from '../utils/api';

import {
  initializeTrainerTable,
  getTrainers,
  saveTrainers,
} from '../database/trainerDatabase';

const TrainerContext = createContext(null);

export const TrainerProvider = ({ children }) => {
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const syncingRef = useRef(false);
  const mountedRef = useRef(false);

  // SQLite 에서 트레이너 로딩
  const loadLocalTrainers = useCallback(async () => {
    try {
      await initializeTrainerTable();

      const data = await getTrainers();

      if (mountedRef.current) {
        setTrainers(data || []);
      }
    } catch (error) {
      console.error('Error loading local trainers:', error);
    }
  }, []);

  // 서버에서 트레이너 동기화
  const syncTrainers = useCallback(async () => {
    if (syncingRef.current) return;

    syncingRef.current = true;

    try {
      const networkState = await NetInfo.fetch();

      const isOnline =
        networkState.isConnected &&
        networkState.isInternetReachable !== false;

      if (!isOnline) return;

      const response = await authFetch('/trainers', {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch trainers');
      }

      const data = await response.json();

      if (!Array.isArray(data.trainer_list)) {
        throw new Error('Invalid trainer data');
      }

      // SQLite 저장
      await saveTrainers(data.trainer_list);

      // SQLite 에서 다시 읽기
      const localTrainers = await getTrainers();

      if (mountedRef.current) {
        setTrainers(localTrainers || []);
      }
    } catch (error) {
      console.error('Error syncing trainers:', error);
    } finally {
      syncingRef.current = false;
    }
  }, []);

  // 트레이너 가져오기
  const fetchTrainers = useCallback(async () => {
    await syncTrainers();
  }, [syncTrainers]);

  // 새로고침
  const refreshTrainers = useCallback(async () => {
    setRefreshing(true);

    try {
      await syncTrainers();
    } finally {
      if (mountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [syncTrainers]);

  useEffect(() => {
    mountedRef.current = true;

    const initialize = async () => {
      try {
        // 1. SQLite 먼저 로딩
        await loadLocalTrainers();
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }

      // 2. 인터넷 연결 시 서버 동기화
      await syncTrainers();
    };

    initialize();

    // 3. 인터넷 연결 복구 시 자동 동기화
    const unsubscribe = NetInfo.addEventListener(state => {
      const isOnline =
        state.isConnected &&
        state.isInternetReachable !== false;

      if (isOnline) {
        syncTrainers();
      }
    });

    return () => {
      mountedRef.current = false;
      unsubscribe();
    };
  }, [loadLocalTrainers, syncTrainers]);

  return (
    <TrainerContext.Provider
      value={{
        trainers,
        loading,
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
    throw new Error(
      'useTrainerContext must be used within TrainerProvider'
    );
  }

  return context;
};
