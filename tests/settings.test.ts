import { describe, expect, it } from 'vitest';
import {
  defaultMealTypes,
  getCachedLanguage,
  getLanguage,
  getMealTypes,
  setLanguage,
  setMealTypes,
} from '../src/data/settings';

describe('settings', () => {
  it('defaults: Hebrew and four built-in meal types', async () => {
    expect(getCachedLanguage()).toBe('he');
    expect(await getLanguage()).toBe('he');
    expect((await getMealTypes()).map((m) => m.defaultKey)).toEqual([
      'breakfast',
      'lunch',
      'dinner',
      'snack',
    ]);
  });

  it('persists language in IndexedDB and the startup cache', async () => {
    await setLanguage('en');
    expect(await getLanguage()).toBe('en');
    expect(getCachedLanguage()).toBe('en');
  });

  it('persists an edited meal type list, including an empty one', async () => {
    const list = [...defaultMealTypes(), { id: 'x', name: 'ארוחת ביניים' }];
    await setMealTypes(list);
    expect(await getMealTypes()).toEqual(list);
    await setMealTypes([]);
    expect(await getMealTypes()).toEqual([]);
  });
});
