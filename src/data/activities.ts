import type { Activity, ActivityDraft } from '../types';
import { MAX_DISTANCE_KM, MAX_DURATION_MIN, MAX_TEXT_LENGTH } from '../types';
import { ACTIVITIES_STORE, openDb, requestToPromise, transactionDone } from './db';
import { ValidationError } from './entries';
import { normalizeForSearch } from '../utils/text';

/** Trims the description, drops empty optional values and validates (FR-010). */
export function sanitizeActivity(draft: ActivityDraft): ActivityDraft {
  const text = draft.text.trim();
  if (!text) throw new ValidationError('emptyActivityText');
  if (text.length > MAX_TEXT_LENGTH) throw new ValidationError('textTooLong');
  if (!Number.isFinite(draft.doneAt)) throw new ValidationError('invalidDate');
  const clean: ActivityDraft = { text, doneAt: draft.doneAt };
  if (draft.durationMin !== undefined) {
    const minutes = Math.round(draft.durationMin);
    if (!Number.isFinite(minutes) || minutes <= 0 || minutes > MAX_DURATION_MIN)
      throw new ValidationError('invalidDuration');
    clean.durationMin = minutes;
  }
  if (draft.distanceKm !== undefined) {
    const km = Math.round(draft.distanceKm * 100) / 100;
    if (!Number.isFinite(km) || km <= 0 || km > MAX_DISTANCE_KM)
      throw new ValidationError('invalidDistance');
    clean.distanceKm = km;
  }
  return clean;
}

export async function addActivity(draft: ActivityDraft): Promise<Activity> {
  const now = Date.now();
  const activity: Activity = {
    ...sanitizeActivity(draft),
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  const db = await openDb();
  const tx = db.transaction(ACTIVITIES_STORE, 'readwrite');
  tx.objectStore(ACTIVITIES_STORE).add(activity);
  await transactionDone(tx);
  return activity;
}

export async function updateActivity(id: string, draft: ActivityDraft): Promise<Activity> {
  const db = await openDb();
  const tx = db.transaction(ACTIVITIES_STORE, 'readwrite');
  const store = tx.objectStore(ACTIVITIES_STORE);
  const existing = (await requestToPromise(store.get(id))) as Activity | undefined;
  if (!existing) {
    tx.abort();
    throw new Error('Activity not found');
  }
  const activity: Activity = {
    ...sanitizeActivity(draft),
    id,
    createdAt: existing.createdAt,
    updatedAt: Date.now(),
  };
  store.put(activity);
  await transactionDone(tx);
  return activity;
}

export async function deleteActivity(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(ACTIVITIES_STORE, 'readwrite');
  tx.objectStore(ACTIVITIES_STORE).delete(id);
  await transactionDone(tx);
}

/** Activities with start <= doneAt < end, sorted by time ascending. */
export async function getActivitiesInRange(start: number, end: number): Promise<Activity[]> {
  const db = await openDb();
  const tx = db.transaction(ACTIVITIES_STORE, 'readonly');
  const index = tx.objectStore(ACTIVITIES_STORE).index('doneAt');
  return (await requestToPromise(
    index.getAll(IDBKeyRange.bound(start, end, false, true)),
  )) as Activity[];
}

export async function getAllActivities(): Promise<Activity[]> {
  const db = await openDb();
  const tx = db.transaction(ACTIVITIES_STORE, 'readonly');
  return (await requestToPromise(
    tx.objectStore(ACTIVITIES_STORE).index('doneAt').getAll(),
  )) as Activity[];
}

/** Case-insensitive search in the description. Newest first. */
export async function searchActivities(query: string): Promise<Activity[]> {
  const needle = normalizeForSearch(query);
  if (!needle) return [];
  return (await getAllActivities())
    .filter((a) => normalizeForSearch(a.text).includes(needle))
    .sort((a, b) => b.doneAt - a.doneAt);
}

/** Inserts or replaces activities by id (used by restore). Returns the number written. */
export async function upsertActivities(activities: Activity[]): Promise<number> {
  if (activities.length === 0) return 0;
  const db = await openDb();
  const tx = db.transaction(ACTIVITIES_STORE, 'readwrite');
  const store = tx.objectStore(ACTIVITIES_STORE);
  for (const activity of activities) store.put(activity);
  await transactionDone(tx);
  return activities.length;
}
