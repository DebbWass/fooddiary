// @vitest-environment node
// Node environment: native Blob is structured-cloneable by fake-indexeddb.
import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  addEntry,
  deleteEntry,
  getAllEntries,
  getEntriesInRange,
  getEntry,
  searchEntries,
  updateEntry,
  upsertEntries,
} from '../src/data/entries';
import { addDays, startOfDay } from '../src/utils/dates';
import type { Entry } from '../src/types';

const day = new Date(2026, 11, 6).getTime();
const at = (h: number, m = 0, d = day) => new Date(d).setHours(h, m, 0, 0);

describe('entries repository', () => {
  it('adds an entry with trimmed text and only set optional fields', async () => {
    const entry = await addEntry({ text: '  Tuna salad  ', eatenAt: at(13), note: '   ' });
    expect(entry.text).toBe('Tuna salad');
    expect(entry.id).toBeTruthy();
    expect(entry).not.toHaveProperty('note');
    expect(await getEntry(entry.id)).toEqual(entry);
  });

  it('rejects empty text and invalid dates', async () => {
    await expect(addEntry({ text: '   ', eatenAt: at(8) })).rejects.toBeInstanceOf(ValidationError);
    await expect(addEntry({ text: 'x', eatenAt: NaN })).rejects.toMatchObject({
      code: 'invalidDate',
    });
    await expect(addEntry({ text: 'x'.repeat(2001), eatenAt: at(8) })).rejects.toMatchObject({
      code: 'textTooLong',
    });
    expect(await getAllEntries()).toHaveLength(0);
  });

  it('stores mixed Hebrew/English text and all details including a photo', async () => {
    const photo = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
    const entry = await addEntry({
      text: 'יוגורט עם granola',
      eatenAt: at(7, 45),
      mealTypeId: 'breakfast',
      hungerBefore: 4,
      fullnessAfter: 3,
      note: 'רגועה',
      photo,
    });
    const stored = (await getEntry(entry.id))!;
    expect(stored.text).toBe('יוגורט עם granola');
    expect(stored.hungerBefore).toBe(4);
    expect(stored.fullnessAfter).toBe(3);
    expect(stored.photo).toBeInstanceOf(Blob);
    expect(stored.photo!.size).toBe(3);
  });

  it('returns entries of one day only, sorted by time', async () => {
    await addEntry({ text: 'late', eatenAt: at(23, 59) });
    await addEntry({ text: 'early', eatenAt: at(0, 0) });
    await addEntry({ text: 'yesterday', eatenAt: at(12, 0, addDays(day, -1)) });
    await addEntry({ text: 'tomorrow', eatenAt: at(0, 0, addDays(day, 1)) });
    const list = await getEntriesInRange(day, addDays(day, 1));
    expect(list.map((e) => e.text)).toEqual(['early', 'late']);
  });

  it('updates an entry, keeping createdAt and clearing removed fields', async () => {
    const entry = await addEntry({ text: 'Apple', eatenAt: at(10), note: 'n', hungerBefore: 2 });
    const updated = await updateEntry(entry.id, { text: 'Green apple', eatenAt: at(11) });
    expect(updated.createdAt).toBe(entry.createdAt);
    expect(updated.updatedAt).toBeGreaterThanOrEqual(entry.updatedAt);
    const stored = (await getEntry(entry.id))!;
    expect(stored.text).toBe('Green apple');
    expect(stored.eatenAt).toBe(at(11));
    expect(stored.note).toBeUndefined();
    expect(stored.hungerBefore).toBeUndefined();
  });

  it('fails to update a missing entry', async () => {
    await expect(updateEntry('missing', { text: 'x', eatenAt: at(1) })).rejects.toThrow();
  });

  it('deletes an entry', async () => {
    const entry = await addEntry({ text: 'Bread', eatenAt: at(9) });
    await deleteEntry(entry.id);
    expect(await getEntry(entry.id)).toBeUndefined();
  });

  it('searches text and notes, case-insensitive, newest first', async () => {
    await addEntry({ text: 'Dark Chocolate', eatenAt: at(16) });
    await addEntry({ text: 'עוגת שוקולד', eatenAt: at(20) });
    await addEntry({ text: 'Tea', eatenAt: at(21), note: 'with a bit of chocolate' });
    await addEntry({ text: 'Salad', eatenAt: at(13) });
    expect((await searchEntries('CHOCOLATE')).map((e) => e.text)).toEqual([
      'Tea',
      'Dark Chocolate',
    ]);
    expect((await searchEntries('שוקולד')).map((e) => e.text)).toEqual(['עוגת שוקולד']);
    expect(await searchEntries('   ')).toEqual([]);
    expect(await searchEntries('pizza')).toEqual([]);
  });

  it('upserts entries by id without touching others', async () => {
    const keep = await addEntry({ text: 'Keep me', eatenAt: at(8) });
    const replaced = await addEntry({ text: 'Old', eatenAt: at(9) });
    const imported: Entry[] = [
      { ...replaced, text: 'New' },
      { id: 'imported-1', text: 'Imported', eatenAt: at(10), createdAt: 1, updatedAt: 1 },
    ];
    expect(await upsertEntries(imported)).toBe(2);
    const all = await getAllEntries();
    expect(all.map((e) => e.text).sort()).toEqual(['Imported', 'Keep me', 'New']);
    expect(all.find((e) => e.id === keep.id)!.text).toBe('Keep me');
    expect(startOfDay(all[0]!.eatenAt)).toBe(day);
  });
});
