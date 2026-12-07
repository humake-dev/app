import { LocaleConfig } from 'react-native-calendars';
import { useTranslation } from 'react-i18next';

/**
 * react-native-calendars 언어 설정 (PT/출석 달력 공통)
 *
 * useEffect 에서 설정하면 달력이 먼저 기본값(영어)으로 그려진 뒤에 적용되므로
 * 렌더 중에 바로 설정한다. 반환값(lang)을 <Calendar key={lang}> 로 넘기면
 * 언어가 바뀔 때 달력이 다시 만들어진다.
 */
export const useCalendarLocale = (): string => {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language || 'ko';

  if (LocaleConfig.defaultLocale !== lang || !LocaleConfig.locales[lang]) {
    LocaleConfig.locales[lang] = {
      monthNames: t('calendar.monthNames', { returnObjects: true }) as string[],
      monthNamesShort: t('calendar.monthNamesShort', { returnObjects: true }) as string[],
      dayNames: t('calendar.dayNames', { returnObjects: true }) as string[],
      dayNamesShort: t('calendar.dayNamesShort', { returnObjects: true }) as string[],
      today: t('calendar.today'),
    };
    LocaleConfig.defaultLocale = lang;
  }

  return lang;
};
