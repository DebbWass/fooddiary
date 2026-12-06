import { describe, expect, it } from 'vitest';
import {
  BackupFormatError,
  backupFileName,
  blobToDataUrl,
  buildTextExport,
  createBackup,
  mergeMealTypes,
  parseBackup,
} from '../src/utils/backup';
import { createI18n } from '../src/i18n/i18n';
import { defaultMealTypes } from '../src/data/settings';
import type { Entry } from '../src/types';

const base: Entry = {
  id: 'a',
  text: 'סלט עם tuna',
  eatenAt: new Date(2026, 11, 6, 13, 5).getTime(),
  mealTypeId: 'lunch',
  hungerBefore: 3,
  fullnessAfter: 4,
  note: 'טעים',
  createdAt: 1,
  updatedAt: 2,
};

describe('backup', () => {
  it('round-trips entries, photos and meal types', async () => {
    const photo = new Blob([new Uint8Array([255, 216, 255, 0, 7])], { type: 'image/jpeg' });
    const entries: Entry[] = [
      base,
      { id: 'b', text: 'Apple', eatenAt: 5, createdAt: 5, updatedAt: 5, photo },
    ];
    const mealTypes = [...defaultMealTypes(), { id: 'c', name: 'Brunch' }];
    const file = await createBackup(entries, mealTypes);
    const parsed = parseBackup(JSON.stringify(file));

    expect(parsed.mealTypes).toEqual(mealTypes);
    expect(parsed.entries[0]).toEqual(base);
    const restoredPhoto = parsed.entries[1]!.photo!;
    expect(restoredPhoto.type).toBe('image/jpeg');
    expect(await blobToDataUrl(restoredPhoto)).toBe(await blobToDataUrl(photo));
  });

  it.each([
    ['not JSON', '{oops'],
    ['wrong app', JSON.stringify({ app: 'other', version: 1, entries: [] })],
    ['future version', JSON.stringify({ app: 'food-diary', version: 99, entries: [] })],
    ['missing entries', JSON.stringify({ app: 'food-diary', version: 1 })],
    [
      'empty text',
      JSON.stringify({ app: 'food-diary', version: 1, entries: [{ ...base, text: ' ' }] }),
    ],
    [
      'bad scale',
      JSON.stringify({ app: 'food-diary', version: 1, entries: [{ ...base, hungerBefore: 9 }] }),
    ],
    [
      'bad time',
      JSON.stringify({ app: 'food-diary', version: 1, entries: [{ ...base, eatenAt: 'x' }] }),
    ],
    [
      'bad photo',
      JSON.stringify({ app: 'food-diary', version: 1, entries: [{ ...base, photo: 'http://x' }] }),
    ],
  ])('rejects invalid file: %s', (_name, json) => {
    expect(() => parseBackup(json)).toThrow(BackupFormatError);
  });

  it('merges meal types without dropping existing ones', () => {
    const existing = [
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
    ];
    const imported = [
      { id: 'b', name: 'B2' },
      { id: 'c', name: 'C' },
    ];
    expect(mergeMealTypes(existing, imported)).toEqual([...existing, { id: 'c', name: 'C' }]);
  });

  it('builds a readable text export grouped by day', () => {
    const text = buildTextExport(
      [
        {
          ...base,
          id: 'z',
          text: 'Coffee',
          eatenAt: new Date(2026, 11, 6, 8).getTime(),
          mealTypeId: undefined,
          hungerBefore: undefined,
          fullnessAfter: undefined,
          note: undefined,
        },
        base,
      ],
      defaultMealTypes(),
      createI18n('he'),
    );
    const lines = text.split('\n');
    expect(lines[0]).toBe('יומן אוכל');
    expect(text).toContain('== יום ראשון, 6 בדצמבר 2026 ==');
    expect(text.indexOf('Coffee')).toBeLessThan(text.indexOf('סלט'));
    expect(text).toContain('13:05 · ארוחת צהריים — סלט עם tuna');
    expect(text).toContain('רעב לפני: 3/5 · שובע אחרי: 4/5');
    expect(text).toContain('הערה: טעים');
  });

  it('names files with the date', () => {
    const now = new Date(2026, 11, 6).getTime();
    expect(backupFileName('json', now)).toBe('food-diary-backup-2026-12-06.json');
    expect(backupFileName('txt', now)).toBe('food-diary-export-2026-12-06.txt');
  });
});
