import type { Entry, EntryDraft } from '../types';
import { MAX_TEXT_LENGTH } from '../types';
import { ENTRIES_STORE, openDb, requestToPromise, transactionDone } from './db';
import { normalizeForSearch } from '../utils/text';

export class ValidationError extends Error {
  constructor(
    public readonly code:
      | 'emptyText'
      | 'emptyActivityText'
      | 'textTooLong'
      | 'invalidDate'
      | 'invalidDuration'
      | 'invalidDistance'
      | 'invalidWeight',
  ) {
    super(code);
    this.name = 'ValidationError';
  }
}

/** Trims text fields, drops empty optional values and validates. */
export function sanitizeDraft(draft: EntryDraft): EntryDraft {
  const text = draft.text.trim();
  if (!text) throw new ValidationError('emptyText');
  if (text.length > MAX_TEXT_LENGTH) throw new ValidationError('textTooLong');
  if (!Number.isFinite(draft.eatenAt)) throw new ValidationError('invalidDate');
  const note = draft.note?.trim();
  if (note && note.length > MAX_TEXT_LENGTH) throw new ValidationError('textTooLong');

  const clean: EntryDraft = { text, eatenAt: draft.eatenAt };
  if (draft.mealTypeId) clean.mealTypeId = draft.mealTypeId;
  if (draft.hungerBefore) clean.hungerBefore = draft.hungerBefore;
  if (draft.fullnessAfter) clean.fullnessAfter = draft.fullnessAfter;
  if (note) clean.note = note;
  if (draft.photo) clean.photo = draft.photo;
  return clean;
}

function newId(): string {
  return crypto.randomUUID();
}

export async function addEntry(draft: EntryDraft): Promise<Entry> {
  const now = Date.now();
  const entry: Entry = { ...sanitizeDraft(draft), id: newId(), createdAt: now, updatedAt: now };
  const db = await openDb();
  const tx = db.transaction(ENTRIES_STORE, 'readwrite');
  tx.objectStore(ENTRIES_STORE).add(entry);
  await transactionDone(tx);
  return entry;
}

export async function updateEntry(id: string, draft: EntryDraft): Promise<Entry> {
  const db = await openDb();
  const tx = db.transaction(ENTRIES_STORE, 'readwrite');
  const store = tx.objectStore(ENTRIES_STORE);
  const existing = (await requestToPromise(store.get(id))) as Entry | undefined;
  if (!existing) {
    tx.abort();
    throw new Error('Entry not found');
  }
  const entry: Entry = {
    ...sanitizeDraft(draft),
    id,
    createdAt: existing.createdAt,
    updatedAt: Date.now(),
  };
  store.put(entry);
  await transactionDone(tx);
  return entry;
}

export async function deleteEntry(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(ENTRIES_STORE, 'readwrite');
  tx.objectStore(ENTRIES_STORE).delete(id);
  await transactionDone(tx);
}

export async function getEntry(id: string): Promise<Entry | undefined> {
  const db = await openDb();
  const tx = db.transaction(ENTRIES_STORE, 'readonly');
  return (await requestToPromise(tx.objectStore(ENTRIES_STORE).get(id))) as Entry | undefined;
}

/** Entries with start <= eatenAt < end, sorted by time ascending. */
export async function getEntriesInRange(start: number, end: number): Promise<Entry[]> {
  const db = await openDb();
  const tx = db.transaction(ENTRIES_STORE, 'readonly');
  const index = tx.objectStore(ENTRIES_STORE).index('eatenAt');
  const range = IDBKeyRange.bound(start, end, false, true);
  return (await requestToPromise(index.getAll(range))) as Entry[];
}

export async function getAllEntries(): Promise<Entry[]> {
  const db = await openDb();
  const tx = db.transaction(ENTRIES_STORE, 'readonly');
  const index = tx.objectStore(ENTRIES_STORE).index('eatenAt');
  return (await requestToPromise(index.getAll())) as Entry[];
}

/** Case-insensitive search in text and note. Newest first. */
export async function searchEntries(query: string): Promise<Entry[]> {
  const needle = normalizeForSearch(query);
  if (!needle) return [];
  const all = await getAllEntries();
  return all
    .filter(
      (e) =>
        normalizeForSearch(e.text).includes(needle) ||
        (e.note ? normalizeForSearch(e.note).includes(needle) : false),
    )
    .sort((a, b) => b.eatenAt - a.eatenAt);
}

/** Inserts or replaces entries by id (used by restore). Returns the number written. */
export async function upsertEntries(entries: Entry[]): Promise<number> {
  if (entries.length === 0) return 0;
  const db = await openDb();
  const tx = db.transaction(ENTRIES_STORE, 'readwrite');
  const store = tx.objectStore(ENTRIES_STORE);
  for (const entry of entries) store.put(entry);
  await transactionDone(tx);
  return entries.length;
}
