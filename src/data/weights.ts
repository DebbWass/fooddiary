import type { WeightDraft, WeightRecord } from '../types';
import { MAX_TEXT_LENGTH, MAX_WEIGHT_KG, MIN_WEIGHT_KG } from '../types';
import { WEIGHTS_STORE, openDb, requestToPromise, transactionDone } from './db';
import { ValidationError } from './entries';
import { fromDateAndTime } from '../utils/dates';

/** Rounds to one decimal and validates (FR-011). */
export function sanitizeWeight(draft: WeightDraft): WeightDraft {
  if (!Number.isFinite(fromDateAndTime(draft.date, '00:00')))
    throw new ValidationError('invalidDate');
  const kg = Math.round(draft.kg * 10) / 10;
  if (!Number.isFinite(kg) || kg < MIN_WEIGHT_KG || kg > MAX_WEIGHT_KG)
    throw new ValidationError('invalidWeight');
  const clean: WeightDraft = { date: draft.date, kg };
  const note = draft.note?.trim();
  if (note && note.length > MAX_TEXT_LENGTH) throw new ValidationError('textTooLong');
  if (note) clean.note = note;
  return clean;
}

/**
 * Saves the weight of a day, replacing any earlier value of that day.
 * When the date changes while editing, pass the previous date so it is moved.
 */
export async function saveWeight(draft: WeightDraft, previousDate?: string): Promise<WeightRecord> {
  const clean = sanitizeWeight(draft);
  const db = await openDb();
  const tx = db.transaction(WEIGHTS_STORE, 'readwrite');
  const store = tx.objectStore(WEIGHTS_STORE);
  const existing = (await requestToPromise(store.get(clean.date))) as WeightRecord | undefined;
  const now = Date.now();
  const record: WeightRecord = { ...clean, createdAt: existing?.createdAt ?? now, updatedAt: now };
  if (previousDate && previousDate !== clean.date) store.delete(previousDate);
  store.put(record);
  await transactionDone(tx);
  return record;
}

export async function deleteWeight(date: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(WEIGHTS_STORE, 'readwrite');
  tx.objectStore(WEIGHTS_STORE).delete(date);
  await transactionDone(tx);
}

export async function getWeight(date: string): Promise<WeightRecord | undefined> {
  const db = await openDb();
  const tx = db.transaction(WEIGHTS_STORE, 'readonly');
  return (await requestToPromise(tx.objectStore(WEIGHTS_STORE).get(date))) as
    WeightRecord | undefined;
}

/** Weights with from <= date <= to ("YYYY-MM-DD", inclusive), oldest first. */
export async function getWeightsInRange(from: string, to: string): Promise<WeightRecord[]> {
  const db = await openDb();
  const tx = db.transaction(WEIGHTS_STORE, 'readonly');
  return (await requestToPromise(
    tx.objectStore(WEIGHTS_STORE).getAll(IDBKeyRange.bound(from, to)),
  )) as WeightRecord[];
}

/** All weights, oldest first. */
export async function getAllWeights(): Promise<WeightRecord[]> {
  const db = await openDb();
  const tx = db.transaction(WEIGHTS_STORE, 'readonly');
  return (await requestToPromise(tx.objectStore(WEIGHTS_STORE).getAll())) as WeightRecord[];
}

/** Inserts or replaces weights by date (used by restore). Returns the number written. */
export async function upsertWeights(weights: WeightRecord[]): Promise<number> {
  if (weights.length === 0) return 0;
  const db = await openDb();
  const tx = db.transaction(WEIGHTS_STORE, 'readwrite');
  const store = tx.objectStore(WEIGHTS_STORE);
  for (const weight of weights) store.put(weight);
  await transactionDone(tx);
  return weights.length;
}
