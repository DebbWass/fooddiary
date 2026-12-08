import { createContext } from 'preact';
import type { ComponentChildren } from 'preact';
import { useContext, useMemo } from 'preact/hooks';
import type { DefaultMealKey, Language, MealType } from '../types';
import { STRINGS, type StringKey } from './strings';
import { addDays, startOfDay } from '../utils/dates';

type Params = Record<string, string | number>;

const LOCALES: Record<Language, string> = { he: 'he-IL', en: 'en-US' };

const MEAL_KEYS: Record<DefaultMealKey, StringKey> = {
  breakfast: 'mealBreakfast',
  lunch: 'mealLunch',
  dinner: 'mealDinner',
  snack: 'mealSnack',
};

export function translate(language: Language, key: StringKey, params?: Params): string {
  const template = STRINGS[language][key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export function directionOf(language: Language): 'rtl' | 'ltr' {
  return language === 'he' ? 'rtl' : 'ltr';
}

/** Translation and locale-aware formatting bound to one language. */
export function createI18n(language: Language) {
  const locale = LOCALES[language];
  const timeFormat = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    ...(language === 'he' ? { hourCycle: 'h23' as const } : {}),
  });
  const dayFormat = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const fullDateFormat = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const monthFormat = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  const weekdayNarrow = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
  const weekdayLong = new Intl.DateTimeFormat(locale, { weekday: 'long' });
  const shortDateFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const shortDateYearFormat = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  });
  const weightFormat = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const distanceFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });

  const t = (key: StringKey, params?: Params) => translate(language, key, params);

  return {
    language,
    locale,
    dir: directionOf(language),
    t,
    formatTime: (time: number) => timeFormat.format(time),
    /** e.g. "Sunday, 6 December" — with the year if it is not the current year. */
    formatDay: (time: number) =>
      new Date(time).getFullYear() === new Date().getFullYear()
        ? dayFormat.format(time)
        : fullDateFormat.format(time),
    formatFullDate: (time: number) => fullDateFormat.format(time),
    formatMonth: (time: number) => monthFormat.format(time),
    /** e.g. "8 Dec", or "8 Dec 25" when `withYear` is set (graph axis). */
    formatShortDate: (time: number, withYear = false) =>
      (withYear ? shortDateYearFormat : shortDateFormat).format(time),
    /** Number only, one decimal, e.g. "62.4". */
    formatKg: (kg: number) => weightFormat.format(kg),
    /** e.g. "62.4 kg". */
    formatWeight: (kg: number) => t('weightValue', { kg: weightFormat.format(kg) }),
    /** e.g. "5.25 km". */
    formatDistance: (km: number) => t('distanceValue', { km: distanceFormat.format(km) }),
    /** e.g. "45 min", "1 h", "1 h 30 min". */
    formatDuration: (minutes: number) => {
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      if (h === 0) return t('durationMinutes', { m });
      return m === 0 ? t('durationHours', { h }) : t('durationHoursMinutes', { h, m });
    },
    /** "Today" / "Yesterday" / null. */
    relativeDayName: (time: number): string | null => {
      const today = startOfDay(Date.now());
      const day = startOfDay(time);
      if (day === today) return t('today');
      if (day === addDays(today, -1)) return t('yesterday');
      return null;
    },
    /** Short and long weekday names starting from Sunday. */
    weekdays: (() => {
      // 2023-01-01 was a Sunday.
      const sunday = new Date(2023, 0, 1).getTime();
      return Array.from({ length: 7 }, (_, i) => {
        const day = addDays(sunday, i);
        return { short: weekdayNarrow.format(day), long: weekdayLong.format(day) };
      });
    })(),
    mealTypeName: (mealType: MealType): string =>
      mealType.name ?? (mealType.defaultKey ? t(MEAL_KEYS[mealType.defaultKey]) : ''),
  };
}

export type I18n = ReturnType<typeof createI18n>;

const I18nContext = createContext<I18n>(createI18n('he'));

export function I18nProvider(props: { language: Language; children: ComponentChildren }) {
  const value = useMemo(() => createI18n(props.language), [props.language]);
  return <I18nContext.Provider value={value}>{props.children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}
