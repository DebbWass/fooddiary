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
import type { Activity, Entry, WeightRecord } from '../src/types';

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

  it('round-trips activities, weights and tracker switches (version 2)', async () => {
    const activities: Activity[] = [
      {
        id: 'r',
        text: 'ריצה',
        doneAt: 10,
        durationMin: 30,
        distanceKm: 5.5,
        createdAt: 1,
        updatedAt: 1,
      },
      { id: 'y', text: 'Yoga', doneAt: 20, createdAt: 1, updatedAt: 1 },
    ];
    const weights: WeightRecord[] = [
      { date: '2026-12-06', kg: 62.4, note: 'בוקר', createdAt: 1, updatedAt: 2 },
    ];
    const file = await createBackup([base], defaultMealTypes(), {
      activities,
      weights,
      features: { activity: true, weight: false },
    });
    expect(file.version).toBe(2);
    const parsed = parseBackup(JSON.stringify(file));
    expect(parsed.activities).toEqual(activities);
    expect(parsed.weights).toEqual(weights);
    expect(parsed.features).toEqual({ activity: true });
  });

  it('still restores a version 1 backup (no activities or weights)', () => {
    const parsed = parseBackup(
      JSON.stringify({
        app: 'food-diary',
        version: 1,
        settings: { mealTypes: [] },
        entries: [base],
      }),
    );
    expect(parsed.entries).toEqual([base]);
    expect(parsed.activities).toEqual([]);
    expect(parsed.weights).toEqual([]);
    expect(parsed.features).toEqual({});
  });

  it.each([
    [
      'activity without text',
      { activities: [{ id: 'a', text: ' ', doneAt: 1, createdAt: 1, updatedAt: 1 }] },
    ],
    [
      'negative distance',
      {
        activities: [{ id: 'a', text: 'x', doneAt: 1, distanceKm: -2, createdAt: 1, updatedAt: 1 }],
      },
    ],
    ['activities not a list', { activities: 'x' }],
    [
      'weight out of range',
      { weights: [{ date: '2026-12-06', kg: 900, createdAt: 1, updatedAt: 1 }] },
    ],
    [
      'weight with a bad date',
      { weights: [{ date: 'yesterday', kg: 60, createdAt: 1, updatedAt: 1 }] },
    ],
  ])('rejects invalid version 2 data: %s', (_name, extra) => {
    const json = JSON.stringify({ app: 'food-diary', version: 2, entries: [], ...extra });
    expect(() => parseBackup(json)).toThrow(BackupFormatError);
  });

  it('adds weight and activities to the text export, in time order', () => {
    const text = buildTextExport([base], defaultMealTypes(), createI18n('he'), {
      activities: [
        {
          id: 'r',
          text: 'ריצה בפארק',
          doneAt: new Date(2026, 11, 6, 7, 30).getTime(),
          durationMin: 45,
          distanceKm: 6,
          createdAt: 1,
          updatedAt: 1,
        },
        {
          id: 'w',
          text: 'Walk',
          doneAt: new Date(2026, 11, 7, 18).getTime(),
          createdAt: 1,
          updatedAt: 1,
        },
      ],
      weights: [{ date: '2026-12-06', kg: 62, createdAt: 1, updatedAt: 1 }],
    });
    expect(text).toContain(
      [
        '== יום ראשון, 6 בדצמבר 2026 ==',
        'משקל: 62.0 ק״ג',
        '07:30 · פעילות: ריצה בפארק (45 דק׳ · 6 ק״מ)',
        '13:05 · ארוחת צהריים — סלט עם tuna',
      ].join('\n'),
    );
    expect(text).toContain('== יום שני, 7 בדצמבר 2026 ==\n18:00 · פעילות: Walk');
  });

  it('names files with the date', () => {
    const now = new Date(2026, 11, 6).getTime();
    expect(backupFileName('json', now)).toBe('food-diary-backup-2026-12-06.json');
    expect(backupFileName('txt', now)).toBe('food-diary-export-2026-12-06.txt');
  });
});
