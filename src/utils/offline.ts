import { useEffect } from 'react';
import { Alert } from 'react-native';
import { onlineManager } from '@tanstack/react-query';

import i18n from '../../i18n/i18n';

/**
 * 저장/삭제처럼 서버 연결이 꼭 필요한 동작 전에 확인
 * 오프라인이면 안내창을 띄우고 false 반환
 */
export const ensureOnline = (onConfirm?: () => void): boolean => {
  if (onlineManager.isOnline()) return true;

  Alert.alert(
    i18n.t('common.offline_title'),
    i18n.t('common.offline_unavailable'),
    [{ text: i18n.t('common.confirm'), onPress: onConfirm }],
    { cancelable: false },
  );
  return false;
};

/**
 * 입력 폼 진입 시 오프라인이면 안내 후 이전 화면으로 이동
 * (입력 도중 끊긴 경우는 내용이 사라지지 않도록 제출할 때 ensureOnline 으로 확인)
 */
export const useOnlineOnlyForm = (navigation: { goBack: () => void }) => {
  useEffect(() => {
    ensureOnline(() => navigation.goBack());
    // 진입 시 한 번만 확인
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};
