import { describe, expect, it } from 'vitest';
import {
  addActivity,
  deleteActivity,
  getActivitiesInRange,
  getAllActivities,
  searchActivities,
  updateActivity,
  upsertActivities,
} from '../src/data/activities';
import {
  deleteWeight,
  getAllWeights,
  getWeight,
  getWeightsInRange,
  saveWeight,
  upsertWeights,
} from '../src/data/weights';
import { getFeatures, setFeatures } from '../src/data/settings';
import { closeDb, DB_NAME, openDb } from '../src/data/db';
import { addDays } from '../src/utils/dates';
import { numberInputValue, parseOptionalNumber } from '../src/utils/numbers';

const day = new Date(2026, 11, 6).getTime();
const at = (h: number, m = 0, d = day) => new Date(d).setHours(h, m, 0, 0);

describe('activities repository (FR-010)', () => {
  it('adds a free-text activity with optional duration and distance', async () => {
    const run = await addActivity({
      text: '  ריצה בפארק  ',
      doneAt: at(7),
      durationMin: 42.4,
      distanceKm: 6.456,
    });
    expect(run.text).toBe('ריצה בפארק');
    expect(run.durationMin).toBe(42);
    expect(run.distanceKm).toBe(6.46);
    const yoga = await addActivity({ text: 'Yoga', doneAt: at(18) });
    expect(yoga).not.toHaveProperty('durationMin');
    expect(yoga).not.toHaveProperty('distanceKm');
    expect((await getAllActivities()).map((a) => a.text)).toEqual(['ריצה בפארק', 'Yoga']);
  });

  it('rejects an empty description and impossible numbers', async () => {
    await expect(addActivity({ text: ' ', doneAt: at(7) })).rejects.toMatchObject({
      code: 'emptyActivityText',
    });
    await expect(addActivity({ text: 'x', doneAt: NaN })).rejects.toMatchObject({
      code: 'invalidDate',
    });
    for (const durationMin of [0, -5, 1441, NaN])
      await expect(addActivity({ text: 'x', doneAt: at(7), durationMin })).rejects.toMatchObject({
        code: 'invalidDuration',
      });
    for (const distanceKm of [0, -1, 1001, NaN])
      await expect(addActivity({ text: 'x', doneAt: at(7), distanceKm })).rejects.toMatchObject({
        code: 'invalidDistance',
      });
    expect(await getAllActivities()).toHaveLength(0);
  });

  it('returns one day, updates, deletes and searches', async () => {
    const walk = await addActivity({ text: 'Walk', doneAt: at(19), durationMin: 30 });
    await addActivity({ text: 'Swim', doneAt: at(8, 0, addDays(day, 1)) });
    expect((await getActivitiesInRange(day, addDays(day, 1))).map((a) => a.text)).toEqual(['Walk']);

    const updated = await updateActivity(walk.id, { text: 'Long walk', doneAt: at(19) });
    expect(updated.createdAt).toBe(walk.createdAt);
    expect(updated).not.toHaveProperty('durationMin');
    expect((await searchActivities('LONG')).map((a) => a.text)).toEqual(['Long walk']);
    expect(await searchActivities('  ')).toEqual([]);

    await deleteActivity(walk.id);
    expect((await getAllActivities()).map((a) => a.text)).toEqual(['Swim']);
    await expect(updateActivity('missing', { text: 'x', doneAt: at(1) })).rejects.toThrow();
  });

  it('upserts activities by id (restore)', async () => {
    const a = await addActivity({ text: 'Old', doneAt: at(9) });
    expect(
      await upsertActivities([
        { ...a, text: 'New' },
        { id: 'x', text: 'Imported', doneAt: at(10), createdAt: 1, updatedAt: 1 },
      ]),
    ).toBe(2);
    expect((await getAllActivities()).map((x) => x.text)).toEqual(['New', 'Imported']);
  });
});

describe('weights repository (FR-011)', () => {
  it('keeps one weight per day, rounded to one decimal', async () => {
    await saveWeight({ date: '2026-12-06', kg: 62.44 });
    await saveWeight({ date: '2026-12-06', kg: 62.8, note: '  בבוקר ' });
    const stored = (await getWeight('2026-12-06'))!;
    expect(stored.kg).toBe(62.8);
    expect(stored.note).toBe('בבוקר');
    expect(await getAllWeights()).toHaveLength(1);
  });

  it('moves a weight to another date when edited, and deletes', async () => {
    const first = await saveWeight({ date: '2026-12-01', kg: 70 });
    await saveWeight({ date: '2026-12-02', kg: 70.5 }, first.date);
    expect((await getAllWeights()).map((w) => w.date)).toEqual(['2026-12-02']);
    await deleteWeight('2026-12-02');
    expect(await getAllWeights()).toEqual([]);
  });

  it('validates weight and date', async () => {
    for (const kg of [0, 0.5, 501, NaN])
      await expect(saveWeight({ date: '2026-12-06', kg })).rejects.toMatchObject({
        code: 'invalidWeight',
      });
    await expect(saveWeight({ date: '6/12/2026', kg: 60 })).rejects.toMatchObject({
      code: 'invalidDate',
    });
  });

  it('returns an inclusive date range, oldest first, and upserts', async () => {
    await upsertWeights([
      { date: '2026-12-10', kg: 61, createdAt: 1, updatedAt: 1 },
      { date: '2026-11-30', kg: 60, createdAt: 1, updatedAt: 1 },
      { date: '2026-12-01', kg: 60.5, createdAt: 1, updatedAt: 1 },
    ]);
    expect((await getWeightsInRange('2026-12-01', '2026-12-10')).map((w) => w.kg)).toEqual([
      60.5, 61,
    ]);
  });
});

describe('optional trackers setting', () => {
  it('is off by default and remembers the choice', async () => {
    expect(await getFeatures()).toEqual({ activity: false, weight: false });
    await setFeatures({ activity: true, weight: false });
    expect(await getFeatures()).toEqual({ activity: true, weight: false });
  });
});

describe('database upgrade', () => {
  it('upgrades a version 1 database without losing entries', async () => {
    await closeDb();
    await new Promise<void>((resolve) => {
      const del = indexedDB.deleteDatabase(DB_NAME);
      del.onsuccess = del.onerror = () => resolve();
    });
    // Create the version 1 layout with one entry.
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore('entries', { keyPath: 'id' }).createIndex('eatenAt', 'eatenAt');
        db.createObjectStore('settings', { keyPath: 'key' });
      };
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('entries', 'readwrite');
        tx.objectStore('entries').put({
          id: 'e',
          text: 'old',
          eatenAt: 1,
          createdAt: 1,
          updatedAt: 1,
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
    const db = await openDb();
    expect([...db.objectStoreNames].sort()).toEqual([
      'activities',
      'entries',
      'settings',
      'weights',
    ]);
    const tx = db.transaction('entries', 'readonly');
    const count = await new Promise((resolve) => {
      const req = tx.objectStore('entries').count();
      req.onsuccess = () => resolve(req.result);
    });
    expect(count).toBe(1);
  });
});

describe('number input parsing', () => {
  it('accepts dot or comma decimals and rejects other text', () => {
    expect(parseOptionalNumber('')).toBeUndefined();
    expect(parseOptionalNumber('  ')).toBeUndefined();
    expect(parseOptionalNumber('5')).toBe(5);
    expect(parseOptionalNumber('5,25')).toBe(5.25);
    expect(parseOptionalNumber('.5')).toBe(0.5);
    expect(parseOptionalNumber('62.4 ')).toBe(62.4);
    expect(parseOptionalNumber('abc')).toBeNaN();
    expect(parseOptionalNumber('-3')).toBeNaN();
    expect(parseOptionalNumber('1e3')).toBeNaN();
    expect(numberInputValue(undefined)).toBe('');
    expect(numberInputValue(6.5)).toBe('6.5');
  });
});
