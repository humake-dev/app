import i18n from '../../i18n/i18n';

type DateInput = string | number | Date | null | undefined;

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const DEFAULT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};

/**
 * 현재 앱 언어 (i18n 기준)
 */
export const getLocale = (): string =>
  i18n.resolvedLanguage || i18n.language || 'ko';

/**
 * 문자열/숫자/Date → Date
 * 'YYYY-MM-DD' 는 로컬 날짜로 처리 (UTC 변환으로 하루 밀리는 문제 방지)
 */
export const parseDate = (value: DateInput): Date | null => {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'string') {
    const match = value.match(DATE_ONLY_REGEX);
    if (match) {
      const [, y, m, d] = match.map(Number);
      return new Date(y, m - 1, d);
    }
  }

  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

/**
 * 지역화된 날짜 (예: ko "2026년 12월 7일", en "December 7, 2026")
 */
export const formatDate = (
  value: DateInput,
  locale: string = getLocale(),
  options: Intl.DateTimeFormatOptions = DEFAULT_DATE_OPTIONS,
): string => {
  const date = parseDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(locale, options).format(date);
};

/**
 * 지역화된 기간 (예: "2026년 12월 7일 ~ 2027년 1월 5일")
 * 시작/종료 중 하나만 있으면 있는 쪽만 표시
 */
export const formatDateRange = (
  start: DateInput,
  end: DateInput,
  locale: string = getLocale(),
  options: Intl.DateTimeFormatOptions = DEFAULT_DATE_OPTIONS,
): string => {
  const startStr = formatDate(start, locale, options);
  const endStr = formatDate(end, locale, options);

  if (startStr && endStr) return `${startStr} ~ ${endStr}`;
  if (startStr) return `${startStr} ~`;
  if (endStr) return `~ ${endStr}`;
  return '';
};

/**
 * 선택 날짜 (요일 포함) - 캘린더 헤더용
 */
export const formatSelectedDate = (dateString: string, i18nInstance = i18n) =>
  formatDate(
    dateString,
    i18nInstance.resolvedLanguage || i18nInstance.language,
    { ...DEFAULT_DATE_OPTIONS, weekday: 'short' },
  );

/**
 * 로컬 자정 기준 날짜 (시간 제거)
 */
const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/**
 * 오늘(로컬)로부터 며칠 남았는지 (지났으면 음수, 날짜 없으면 null)
 */
export const diffDaysFromToday = (value: DateInput): number | null => {
  const date = parseDate(value);
  if (!date) return null;
  const today = startOfDay(new Date());
  // DST 등 시간 차이 영향을 없애기 위해 반올림
  return Math.round((startOfDay(date).getTime() - today.getTime()) / 86400000);
};

/**
 * 오늘(로컬) 이전 날짜인지 (오늘은 지나지 않은 것으로 처리)
 */
export const isPastDate = (value: DateInput): boolean => {
  const diff = diffDaysFromToday(value);
  return diff !== null && diff < 0;
};
