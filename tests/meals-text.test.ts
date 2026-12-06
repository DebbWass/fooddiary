import { describe, expect, it } from 'vitest';
import { defaultMealKeyForHour, suggestMealTypeId } from '../src/utils/meals';
import { defaultMealTypes } from '../src/data/settings';
import { normalizeForSearch } from '../src/utils/text';

describe('meal suggestion', () => {
  it('maps hours to default meals', () => {
    expect(defaultMealKeyForHour(7)).toBe('breakfast');
    expect(defaultMealKeyForHour(13)).toBe('lunch');
    expect(defaultMealKeyForHour(19)).toBe('dinner');
    expect(defaultMealKeyForHour(16)).toBe('snack');
    expect(defaultMealKeyForHour(23)).toBe('snack');
    expect(defaultMealKeyForHour(2)).toBe('snack');
  });

  it('suggests from the user list and handles deleted defaults', () => {
    const at = (h: number) => new Date(2026, 11, 6, h).getTime();
    const types = defaultMealTypes();
    expect(suggestMealTypeId(at(8), types)).toBe('breakfast');
    const withoutBreakfast = types.filter((m) => m.id !== 'breakfast');
    expect(suggestMealTypeId(at(8), withoutBreakfast)).toBeUndefined();
    expect(suggestMealTypeId(at(8), [])).toBeUndefined();
  });
});

describe('normalizeForSearch', () => {
  it('ignores case, niqqud and extra spaces', () => {
    expect(normalizeForSearch('  Chocolate   CAKE ')).toBe('chocolate cake');
    expect(normalizeForSearch('שׁוֹקוֹלָד')).toBe('שוקולד');
  });
});
