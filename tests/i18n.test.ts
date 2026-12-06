import { describe, expect, it } from 'vitest';
import { STRINGS } from '../src/i18n/strings';
import { createI18n, directionOf, translate } from '../src/i18n/i18n';

describe('i18n', () => {
  it('Hebrew and English define exactly the same non-empty keys', () => {
    const he = Object.keys(STRINGS.he).sort();
    const en = Object.keys(STRINGS.en).sort();
    expect(he).toEqual(en);
    for (const lang of ['he', 'en'] as const)
      for (const [key, value] of Object.entries(STRINGS[lang]))
        expect(value.trim(), `${lang}.${key}`).not.toBe('');
  });

  it('uses the same placeholders in both languages', () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(STRINGS.en) as (keyof typeof STRINGS.en)[])
      expect(placeholders(STRINGS.he[key]), key).toEqual(placeholders(STRINGS.en[key]));
  });

  it('substitutes parameters', () => {
    expect(translate('en', 'restoreDone', { count: 3 })).toBe('3 entries restored.');
    expect(translate('he', 'restoreDone', { count: 3 })).toBe('שוחזרו 3 רשומות.');
  });

  it('direction follows language', () => {
    expect(directionOf('he')).toBe('rtl');
    expect(directionOf('en')).toBe('ltr');
  });

  it('formats time per locale (Hebrew uses 24h)', () => {
    const t = new Date(2026, 11, 6, 14, 5).getTime();
    expect(createI18n('he').formatTime(t)).toBe('14:05');
    expect(createI18n('en').formatTime(t)).toMatch(/02:05\s?PM/);
  });

  it('weekdays start on Sunday', () => {
    expect(createI18n('en').weekdays[0]!.long).toBe('Sunday');
    expect(createI18n('he').weekdays[0]!.long).toBe('יום ראשון');
  });

  it('meal type names: translated defaults, user names win', () => {
    const he = createI18n('he');
    expect(he.mealTypeName({ id: 'lunch', defaultKey: 'lunch' })).toBe('ארוחת צהריים');
    expect(createI18n('en').mealTypeName({ id: 'lunch', defaultKey: 'lunch' })).toBe('Lunch');
    expect(he.mealTypeName({ id: 'lunch', defaultKey: 'lunch', name: 'Brunch' })).toBe('Brunch');
  });
});
