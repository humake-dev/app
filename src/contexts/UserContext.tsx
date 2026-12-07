import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useApiQuery } from '../query/hooks';
import { setApiData } from '../query/queryClient';
import { isAuthError } from '../utils/api';

type AppMode =
  | 'authenticated'
  | 'guest'
  | 'profile'
  | 'login';

interface UserContextType {
  // 사용자
  user: any | null;
  setUser: (user: any | null) => void;

  // Guest 상태
  useGuest: boolean;
  setUseGuest: (value: boolean) => void;

  // Start/Profile 완료 여부
  hasCompletedStart: boolean;
  setHasCompletedStart: (value: boolean) => void;

  // 로그인 여부
  isLoggedIn: boolean;

  // 현재 앱 모드
  appMode: AppMode;

  // AsyncStorage 초기화 완료 여부
  isLoading: boolean;
}

const UserContext =
  createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{
  children: ReactNode;
}> = ({ children }) => {

  const [user, setUserState] = useState<any | null>(null);
  // 저장된 토큰이 있으면 /user 조회 (캐시 우선 → 오프라인에서도 로그인 유지)
  const [hasToken, setHasToken] = useState(false);

  const [useGuest, setUseGuest] =
    useState(false);

  const [hasCompletedStart, setHasCompletedStart] =
    useState(false);

  const [isLoading, setIsLoading] =
    useState(true);

  /*
   * 로그인 여부
   *
   * 기존 앱에서 isLoggedIn을 별도로 관리하고 있었다면
   * 여기서는 user 존재 여부를 기준으로 판단.
   */
  const isLoggedIn = !!user;

  /*
   * 앱 모드
   *
   * authenticated
   * guest
   * profile
   * login
   */
  const getAppMode = (): AppMode => {

    if (isLoggedIn) {
      return 'authenticated';
    }

    if (useGuest && hasCompletedStart) {
      return 'guest';
    }

    if (useGuest && !hasCompletedStart) {
      return 'profile';
    }

    return 'login';
  };

  const appMode = getAppMode();

  /*
   * 앱 시작 시 저장된 상태 불러오기
   */
  useEffect(() => {

    const loadUserState = async () => {
      try {

        const guest =
          await AsyncStorage.getItem('useGuest');

        const completed =
          await AsyncStorage.getItem(
            'hasCompletedStart'
          );

        const token = await AsyncStorage.getItem('accessToken');
        setHasToken(!!token);

        setUseGuest(guest === 'true');

        setHasCompletedStart(
          completed === 'true'
        );

      } catch (error) {

        console.log(
          'User 상태 확인 실패:',
          error
        );

        // 문제가 생기면 안전하게 로그인부터
        setUseGuest(false);
        setHasCompletedStart(false);

      } finally {

        setIsLoading(false);

      }
    };

    loadUserState();

  }, []);

  const userQuery = useApiQuery('/user', { enabled: hasToken });

  // 서버/캐시의 최신 사용자 정보 반영
  useEffect(() => {
    if (hasToken && userQuery.data) {
      setUserState(userQuery.data);
    }
  }, [hasToken, userQuery.data]);

  // 토큰 만료 → 로그아웃
  useEffect(() => {
    if (isAuthError(userQuery.error)) {
      setHasToken(false);
      setUserState(null);
    }
  }, [userQuery.error]);

  /*
   * 사용자 설정
   * - 값이 있으면 /user 캐시에도 저장 (로그인 직후, 정보 수정 후)
   * - null 이면 로그아웃/게스트 종료
   */
  const setUser = useCallback((value: any | null) => {
    setUserState(value);

    if (value) {
      setApiData('/user', value);
      setHasToken(true);
    } else {
      setHasToken(false);
    }
  }, []);

  const setGuestMode = async (value: boolean) => {
  setUseGuest(value);

  await AsyncStorage.setItem(
    'useGuest',
    value ? 'true' : 'false'
  );
};

  return (
    <UserContext.Provider
      value={{
        user,
        setUser,

        useGuest,
        setUseGuest,

        hasCompletedStart,
        setHasCompletedStart,

        isLoggedIn,

        appMode,

        isLoading,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {

  const context = useContext(UserContext);

  if (!context) {
    throw new Error(
      'useUser must be used within a UserProvider'
    );
  }

  return context;
};

export default UserContext;