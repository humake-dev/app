import { useQuery, UseQueryOptions } from '@tanstack/react-query';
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
