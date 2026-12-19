import React, { useState } from 'react';
import { Image, ImageProps, ImageStyle, StyleProp } from 'react-native';

import { useIsOnline } from '../query/hooks';

interface RemoteImageProps {
  uri: string | null | undefined;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageProps['resizeMode'];
  // 주소가 없거나 불러오지 못했을 때 표시
  fallback?: ImageProps['source'];
}

/**
 * 서버 이미지 공통 컴포넌트
 * - 오프라인이면 유효기간이 지났어도 기기에 저장된 이미지 사용
 * - 실패하면 기본 이미지 표시, 다시 연결되면 재시도
 */
const RemoteImage = ({
  uri,
  style,
  resizeMode = 'cover',
  fallback = require('../../assets/photo_none.gif'),
}: RemoteImageProps) => {
  const isOnline = useIsOnline();
  const attempt = `${uri}|${isOnline}`;
  const [failedAttempt, setFailedAttempt] = useState<string | null>(null);

  if (!uri || failedAttempt === attempt) {
    return <Image source={fallback} style={style} resizeMode="cover" />;
  }

  return (
    <Image
      source={{ uri, cache: isOnline ? 'default' : 'force-cache' }}
      style={style}
      resizeMode={resizeMode}
      onError={() => setFailedAttempt(attempt)}
    />
  );
};

export default RemoteImage;
