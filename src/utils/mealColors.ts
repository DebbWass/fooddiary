import type { DefaultMealKey, MealColor, MealType } from '../types';
import { MEAL_COLORS } from '../types';
import type { StringKey } from '../i18n/strings';

/** Colours of the built-in meal types until the user picks another one (D35). */
export const DEFAULT_MEAL_COLORS: Record<DefaultMealKey, MealColor> = {
  breakfast: 'honey',
  lunch: 'sage',
  dinner: 'lavender',
  snack: 'terracotta',
};

/**
 * Light-mode colour values, used by the PDF. The app itself takes its values (including
 * dark mode) from app.css; tests/meal-colors.test.ts keeps the two in step.
 */
export const MEAL_COLOR_VALUES: Record<
  MealColor,
  { stripe: string; background: string; text: string }
> = {
  honey: { stripe: '#d9a441', background: '#faeeda', text: '#633806' },
  sage: { stripe: '#6e9a72', background: '#e6efe2', text: '#2f4f33' },
  lavender: { stripe: '#8b80c9', background: '#eeedfe', text: '#3c3489' },
  terracotta: { stripe: '#c2643f', background: '#faece7', text: '#712b13' },
  sky: { stripe: '#5b93c7', background: '#e6f1fb', text: '#0c447c' },
  rose: { stripe: '#c9708f', background: '#fbeaf0', text: '#72243e' },
  olive: { stripe: '#8f9a4a', background: '#f0f2dd', text: '#474d17' },
  sand: { stripe: '#9a948a', background: '#f1efe8', text: '#444441' },
};

/** The name of each colour, for screen readers and tooltips. */
export const MEAL_COLOR_LABELS: Record<MealColor, StringKey> = {
  honey: 'mealColorHoney',
  sage: 'mealColorSage',
  lavender: 'mealColorLavender',
  terracotta: 'mealColorTerracotta',
  sky: 'mealColorSky',
  rose: 'mealColorRose',
  olive: 'mealColorOlive',
  sand: 'mealColorSand',
};

export function isMealColor(value: unknown): value is MealColor {
  return (MEAL_COLORS as readonly unknown[]).includes(value);
}

/**
 * The colour of every meal type, by id: the chosen colour, else the default of a built-in
 * type, else the first palette colour not used yet (in list order; repeats once all are used).
 */
export function resolveMealColors(mealTypes: MealType[]): Map<string, MealColor> {
  const colors = new Map<string, MealColor>();
  for (const m of mealTypes) {
    const color = m.color ?? (m.defaultKey ? DEFAULT_MEAL_COLORS[m.defaultKey] : undefined);
    if (color) colors.set(m.id, color);
  }
  for (const m of mealTypes) {
    if (!colors.has(m.id)) colors.set(m.id, nextColor(new Set(colors.values()), colors.size));
  }
  return colors;
}

/** The colour a new meal type gets: the first palette colour no other type uses. */
export function nextFreeMealColor(mealTypes: MealType[]): MealColor {
  const used = resolveMealColors(mealTypes);
  return nextColor(new Set(used.values()), used.size);
}

function nextColor(used: Set<MealColor>, count: number): MealColor {
  return MEAL_COLORS.find((c) => !used.has(c)) ?? MEAL_COLORS[count % MEAL_COLORS.length]!;
}
