const BLOB_BASE_URL = 'https://humake.blob.core.windows.net/humake';

type PictureHolder =
  | {
      picture_url?: string | null;
      picture?: { picture_url?: string | null } | null;
    }
  | null
  | undefined;

/**
 * API 응답(picture.picture_url) / 평탄화된 데이터(picture_url) 모두 지원
 */
export const getPictureFile = (item: PictureHolder): string | null => {
  if (!item) return null;
  return item.picture?.picture_url || item.picture_url || null;
};

/**
 * Azure Blob 이미지 URL 생성 (한글 등 파일명은 인코딩)
 */
export const buildBlobImageUrl = (
  type: 'user' | 'employee' | 'branch',
  ownerId: string | number | null | undefined,
  item: PictureHolder,
): string | null => {
  const file = getPictureFile(item);
  if (!file || ownerId === null || ownerId === undefined) return null;
  return `${BLOB_BASE_URL}/${type}/${ownerId}/${encodeURIComponent(file)}`;
};
