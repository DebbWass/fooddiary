/** Domain types shared across the app. */

export type Language = 'he' | 'en';

/** 1 = a little, 5 = very much. */
export type ScaleValue = 1 | 2 | 3 | 4 | 5;

export const SCALE_VALUES: readonly ScaleValue[] = [1, 2, 3, 4, 5];

export const DEFAULT_MEAL_KEYS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type DefaultMealKey = (typeof DEFAULT_MEAL_KEYS)[number];

export interface MealType {
  id: string;
  /** Set for built-in types; the translated name is shown until the user renames it. */
  defaultKey?: DefaultMealKey;
  /** User-provided name. When set, it overrides the translated default name. */
  name?: string;
}

export interface Entry {
  id: string;
  text: string;
  /** Epoch milliseconds. */
  eatenAt: number;
  mealTypeId?: string;
  hungerBefore?: ScaleValue;
  fullnessAfter?: ScaleValue;
  note?: string;
  photo?: Blob;
  createdAt: number;
  updatedAt: number;
}

/** The editable part of an entry. */
export type EntryDraft = Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>;

export const MAX_TEXT_LENGTH = 2000;
