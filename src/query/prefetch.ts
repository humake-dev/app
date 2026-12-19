import { Image } from 'react-native';

import { buildBlobImageUrl } from '../utils/image';
import { apiKey, getApiData, queryClient } from './queryClient';
import { PREFETCH_LIST_URLS, USER_WEIGHT_URLS, periodUrl } from './resources';

// 목록별로 상세를 미리 받아둘 최근 항목 수
const DETAIL_LIMIT = 20;

/** 상세에만 본문이 있을 수 있는 목록 */
const DETAIL_LISTS: Array<{
  url: string;
  listKey: string;
  // 목록 항목에 본문이 이미 있으면 상세를 받지 않음
  hasBody: (item: any) => boolean;
  // 저장된 상세가 목록보다 오래됐는지 (예: 답변이 새로 달림)
  isOutdated?: (item: any, detail: any) => boolean;
}> = [
  { url: '/messages', listKey: 'message_list', hasBody: item => item.content != null },
  { url: '/notices', listKey: 'notice_list', hasBody: item => item.content != null },
  { url: '/stops', listKey: 'stop_list', hasBody: item => item.description != null },
  {
    url: '/counsels',
    listKey: 'counsel_list',
    hasBody: item =>
      item.content?.content != null && (!item.has_response || item.response != null),
    isOutdated: (item, detail) => !!item.has_response && !detail?.response,
  },
];

const prefetch = (url: string) => queryClient.prefetchQuery({ queryKey: apiKey(url) });

/** SQLite 에서 복원만 되고 끝나지 않도록, 오래된 데이터면 서버에서 다시 받음 */
const refresh = async (url: string) => {
  await prefetch(url);
  // persister 가 복원한 데이터의 실제 저장 시각을 반영할 때까지 대기
  await new Promise<void>(resolve => setTimeout(resolve, 10));
  await prefetch(url);
};

const prefetchImages = (user: any) => {
  const trainers: any[] = getApiData<any>('/trainers')?.trainer_list ?? [];
  const branch = getApiData<any>('/branches/me');

  const urls = [
    buildBlobImageUrl('user', user?.branch_id, user),
    buildBlobImageUrl('employee', user?.branch_id, user?.trainer),
    buildBlobImageUrl('branch', branch?.id, branch),
    ...trainers.map(item => buildBlobImageUrl('employee', item.branch_id, item)),
  ];
  new Set(urls).forEach(url => {
    if (url) Image.prefetch(url).catch(() => {});
  });
};

/**
 * 오프라인에서 볼 데이터 미리 받아두기 (로그인/재연결 시)
 * isCancelled 가 true 가 되면 (로그아웃, 연결 끊김) 중단
 */
export const prefetchForOffline = async (user: any, isCancelled: () => boolean) => {
  const now = new Date();
  // 지난달/이번 달/다음 달 (PT 는 미리 예약됨)
  const months = [-1, 0, 1].map(offset => {
    const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return { year: date.getFullYear(), month: date.getMonth() + 1 };
  });

  await Promise.all(
    [
      ...PREFETCH_LIST_URLS,
      '/branches/me',
      ...months.slice(0, 2).map(month => periodUrl('/entrances', month)),
      ...months.map(month => periodUrl('/reservations', month)),
      ...(user?.user_height?.height ? USER_WEIGHT_URLS : []),
    ].map(refresh),
  );
  if (isCancelled()) return;

  prefetchImages(user);

  // 상세는 서버에 부담을 주지 않도록 하나씩
  for (const { url, listKey, hasBody, isOutdated } of DETAIL_LISTS) {
    const items: any[] = getApiData<any>(url)?.[listKey] ?? [];

    for (const item of items.slice(0, DETAIL_LIMIT)) {
      if (isCancelled()) return;
      if (hasBody(item)) continue;

      const detailUrl = `${url}/${item.id}`;
      await prefetch(detailUrl);
      if (isCancelled()) return;

      if (isOutdated?.(item, getApiData(detailUrl))) {
        await queryClient.prefetchQuery({ queryKey: apiKey(detailUrl), staleTime: 0 });
      }
    }
  }
};
