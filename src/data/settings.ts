import type { Language, MealType } from '../types';
import { DEFAULT_MEAL_KEYS } from '../types';
import { SETTINGS_STORE, openDb, requestToPromise, transactionDone } from './db';

const LANGUAGE_KEY = 'language';
const MEAL_TYPES_KEY = 'mealTypes';
/** localStorage mirror so the UI can render in the right language before IndexedDB opens. */
const LANGUAGE_CACHE_KEY = 'food-diary.language';

export const DEFAULT_LANGUAGE: Language = 'he';

export function isLanguage(value: unknown): value is Language {
  return value === 'he' || value === 'en';
}

export function defaultMealTypes(): MealType[] {
  return DEFAULT_MEAL_KEYS.map((key) => ({ id: key, defaultKey: key }));
}

/** Synchronous best guess of the language at startup. */
export function getCachedLanguage(): Language {
  try {
    const cached = localStorage.getItem(LANGUAGE_CACHE_KEY);
    return isLanguage(cached) ? cached : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

async function readSetting<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  const tx = db.transaction(SETTINGS_STORE, 'readonly');
  const row = (await requestToPromise(tx.objectStore(SETTINGS_STORE).get(key))) as
    { key: string; value: T } | undefined;
  return row?.value;
}

async function writeSetting<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(SETTINGS_STORE, 'readwrite');
  tx.objectStore(SETTINGS_STORE).put({ key, value });
  await transactionDone(tx);
}

export async function getLanguage(): Promise<Language> {
  const value = await readSetting<unknown>(LANGUAGE_KEY);
  return isLanguage(value) ? value : getCachedLanguage();
}

export async function setLanguage(language: Language): Promise<void> {
  try {
    localStorage.setItem(LANGUAGE_CACHE_KEY, language);
  } catch {
    // localStorage may be unavailable (private mode); IndexedDB remains the source of truth.
  }
  await writeSetting(LANGUAGE_KEY, language);
}

export async function getMealTypes(): Promise<MealType[]> {
  const value = await readSetting<MealType[]>(MEAL_TYPES_KEY);
  return Array.isArray(value) ? value : defaultMealTypes();
}

export async function setMealTypes(mealTypes: MealType[]): Promise<void> {
  await writeSetting(MEAL_TYPES_KEY, mealTypes);
}
