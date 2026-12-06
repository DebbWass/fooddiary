import type { DefaultMealKey, MealType } from '../types';

/** Built-in meal that best fits an hour of the day (0–23). */
export function defaultMealKeyForHour(hour: number): DefaultMealKey {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 12 && hour < 16) return 'lunch';
  if (hour >= 18 && hour < 22) return 'dinner';
  return 'snack';
}

/**
 * Suggests a meal type for a time, using the user's list. Only built-in types are suggested;
 * returns undefined if the matching built-in type was deleted.
 */
export function suggestMealTypeId(time: number, mealTypes: MealType[]): string | undefined {
  const key = defaultMealKeyForHour(new Date(time).getHours());
  return mealTypes.find((m) => m.defaultKey === key)?.id;
}
