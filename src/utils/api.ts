import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from '../../Config';

export const AUTH_ERROR_MESSAGES = ['logout', 'Refresh token expired', 'No refresh token'];

// 토큰 만료 등 로그아웃이 필요한 오류
export const isAuthError = (error: any) =>
  AUTH_ERROR_MESSAGES.includes(error?.message);

export const authFetch = async (url: string, options: any = {}) => {
  let accessToken = await AsyncStorage.getItem("accessToken");

  let res = await fetch(`${BASE_URL}`+url, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status !== 401) return res;

  try {
    accessToken = await refreshAccessToken();
  } catch (error: any) {
    // 네트워크 오류는 로그아웃하지 않고 그대로 전달
    if (!isAuthError(error)) throw error;
    await AsyncStorage.multiRemove(["accessToken", "refreshToken"]);
    throw new Error("logout");
  }

  return fetch(`${BASE_URL}`+url, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
    },
  });
};


export const refreshAccessToken = async () => {
  const refreshToken = await AsyncStorage.getItem("refreshToken");

  if (!refreshToken) {
    throw new Error("No refresh token");
  }

  const res = await fetch(`${BASE_URL}/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    // refresh 자체가 만료 → 로그아웃
    await AsyncStorage.multiRemove(["accessToken", "refreshToken"]);
    throw new Error("Refresh token expired");
  }

  const { access_token } = await res.json();
  await AsyncStorage.setItem("accessToken", access_token);

  return access_token;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, url: string) {
    super(`HTTP ${status}: ${url}`);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * JSON API 요청 (react-query queryFn / mutationFn 공통)
 * 응답 본문이 없으면 null 반환
 */
export const apiRequest = async <T = any>(
  url: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {},
): Promise<T> => {
  const response = await authFetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    throw new ApiError(response.status, url);
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
};
