/** Domain types shared across the app. */

export type Language = 'he' | 'en';

/** 1 = a little, 5 = very much. */
export type ScaleValue = 1 | 2 | 3 | 4 | 5;

export const SCALE_VALUES: readonly ScaleValue[] = [1, 2, 3, 4, 5];

export const DEFAULT_MEAL_KEYS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type DefaultMealKey = (typeof DEFAULT_MEAL_KEYS)[number];

/** Calm palette for meal types (CR-005). The colour values live in app.css and mealColors.ts. */
export const MEAL_COLORS = [
  'honey',
  'sage',
  'lavender',
  'terracotta',
  'sky',
  'rose',
  'olive',
  'sand',
] as const;
export type MealColor = (typeof MEAL_COLORS)[number];

export interface MealType {
  id: string;
  /** Set for built-in types; the translated name is shown until the user renames it. */
  defaultKey?: DefaultMealKey;
  /** User-provided name. When set, it overrides the translated default name. */
  name?: string;
  /** Chosen colour. When missing, a default is used (see utils/mealColors.ts). */
  color?: MealColor;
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

/** A physical activity (FR-010). Description is free text, not chosen from a list. */
export interface Activity {
  id: string;
  text: string;
  /** Epoch milliseconds. */
  doneAt: number;
  /** Whole minutes. */
  durationMin?: number;
  /** Kilometres, up to two decimals. */
  distanceKm?: number;
  createdAt: number;
  updatedAt: number;
}

export type ActivityDraft = Omit<Activity, 'id' | 'createdAt' | 'updatedAt'>;

/** At most one weight per day (FR-011). Recorded neutrally: no goals or judgments. */
export interface WeightRecord {
  /** Local date "YYYY-MM-DD"; also the key. */
  date: string;
  /** Kilograms, one decimal. */
  kg: number;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export type WeightDraft = Pick<WeightRecord, 'date' | 'kg' | 'note'>;

/** Optional trackers, switched on in Settings (off by default, D28). */
export interface Features {
  activity: boolean;
  weight: boolean;
}

export const DEFAULT_FEATURES: Features = { activity: false, weight: false };

export const MAX_DURATION_MIN = 24 * 60;
export const MAX_DISTANCE_KM = 1000;
export const MIN_WEIGHT_KG = 1;
export const MAX_WEIGHT_KG = 500;
