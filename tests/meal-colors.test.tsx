import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import appCss from '../src/styles/app.css?raw';
import { App } from '../src/app';
import { addEntry } from '../src/data/entries';
import { defaultMealTypes, getMealTypes, setMealTypes } from '../src/data/settings';
import { createBackup, parseBackup } from '../src/utils/backup';
import { MEAL_COLOR_VALUES, nextFreeMealColor, resolveMealColors } from '../src/utils/mealColors';
import { A4, paginate, type Measure } from '../src/utils/pdfLayout';
import { buildDiaryBlocks } from '../src/utils/pdfDiary';
import { createI18n } from '../src/i18n/i18n';
import { MEAL_COLORS, type MealType } from '../src/types';

describe('meal colours (CR-005)', () => {
  it('gives the built-in meal types their default colours', () => {
    expect(Object.fromEntries(resolveMealColors(defaultMealTypes()))).toEqual({
      breakfast: 'honey',
      lunch: 'sage',
      dinner: 'lavender',
      snack: 'terracotta',
    });
  });

  it('uses a chosen colour, and the next unused colour for a type without one', () => {
    const types: MealType[] = [
      { id: 'snack', defaultKey: 'snack', color: 'sky' },
      { id: 'x', name: 'Brunch' },
      { id: 'y', name: 'Late night', color: 'honey' },
    ];
    const colors = resolveMealColors(types);
    expect(colors.get('snack')).toBe('sky');
    expect(colors.get('y')).toBe('honey');
    expect(colors.get('x')).toBe('sage');
    expect(nextFreeMealColor(types)).toBe('lavender');
    expect(nextFreeMealColor(defaultMealTypes())).toBe('sky');
  });

  it('repeats colours once all eight are used', () => {
    const types: MealType[] = MEAL_COLORS.map((color, i) => ({ id: `m${i}`, name: 'x', color }));
    expect(nextFreeMealColor(types)).toBe('honey');
    expect(resolveMealColors([...types, { id: 'extra', name: 'y' }]).get('extra')).toBe('honey');
  });

  it('keeps the app styles and the PDF values in step, with a dark-mode value for each', () => {
    for (const color of MEAL_COLORS) {
      const rules = appCss.match(new RegExp(`\\[data-meal-color='${color}'\\] \\{([^}]*)\\}`, 'g'));
      expect(rules, color).toHaveLength(2);
      const { stripe, background, text } = MEAL_COLOR_VALUES[color];
      expect(rules![0]).toContain(`--meal-stripe: ${stripe};`);
      expect(rules![0]).toContain(`--meal-bg: ${background};`);
      expect(rules![0]).toContain(`--meal-text: ${text};`);
    }
  });

  it('keeps the colour in a backup and ignores an unknown one', async () => {
    const mealTypes: MealType[] = [
      { id: 'snack', defaultKey: 'snack', color: 'rose' },
      { id: 'x', name: 'Brunch' },
    ];
    const json = JSON.stringify(await createBackup([], mealTypes));
    expect(parseBackup(json).mealTypes).toEqual(mealTypes);
    const data = JSON.parse(json);
    data.settings.mealTypes[0].color = 'neon';
    expect(parseBackup(JSON.stringify(data)).mealTypes[0]).toEqual({
      id: 'snack',
      defaultKey: 'snack',
    });
  });

  it('draws the meal type in the PDF as a label in its colour', () => {
    const blocks = buildDiaryBlocks({
      entries: [
        {
          id: 'a',
          text: 'Almonds',
          eatenAt: new Date(2026, 11, 5, 10).getTime(),
          createdAt: 1,
          updatedAt: 1,
          mealTypeId: 'snack',
        },
      ],
      activities: [],
      weights: [],
      mealTypes: defaultMealTypes(),
      i18n: createI18n('en'),
      range: null,
      now: new Date(2026, 11, 6).getTime(),
    });
    const head = blocks.find((b) => b.head)!.head!;
    expect(head[1]).toEqual({
      text: 'Snack',
      style: 'meal',
      color: MEAL_COLOR_VALUES.terracotta.text,
      background: MEAL_COLOR_VALUES.terracotta.background,
    });

    const measure: Measure = (text) => text.length * 5;
    const [page] = paginate([{ head, paragraphs: [] }], A4, 'rtl', measure);
    const box = page!.find((op) => op.kind === 'box');
    const label = page!.find((op) => op.kind === 'text' && op.text === 'Snack');
    expect(box).toMatchObject({ color: MEAL_COLOR_VALUES.terracotta.background, width: 35 });
    // The label text sits inside its background, padded on both sides.
    expect(label).toMatchObject({ color: MEAL_COLOR_VALUES.terracotta.text, align: 'right' });
    if (box?.kind === 'box' && label?.kind === 'text') {
      expect(label.x).toBe(box.x + box.width - 5);
    }
  });
});

describe('meal colours in the app', () => {
  it('colours the entry card and its meal tag', async () => {
    await addEntry({ text: 'חופן שקדים', eatenAt: Date.now(), mealTypeId: 'snack' });
    render(<App />);
    const text = await screen.findByText('חופן שקדים');
    const card = text.closest('.entry-card') as HTMLElement;
    expect(card.dataset.mealColor).toBe('terracotta');
    expect((card.querySelector('.meal-tag') as HTMLElement).dataset.mealColor).toBe('terracotta');
  });

  it('lets the user choose a colour in Settings, and gives a new type a free colour', async () => {
    // A stored colour (olive) shows that the saved settings have loaded.
    await setMealTypes(
      defaultMealTypes().map((m) => (m.id === 'snack' ? { ...m, color: 'olive' as const } : m)),
    );
    render(<App />);
    fireEvent.click(screen.getByLabelText('הגדרות'));
    const swatch = await screen.findByLabelText('הצבע של „נשנוש”: זית');
    expect(swatch.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(swatch);
    const palette = screen.getByRole('group', { name: 'בחירת צבע ל„נשנוש”' });
    expect(palette.querySelectorAll('button')).toHaveLength(8);
    fireEvent.click(screen.getByRole('button', { name: 'תכלת' }));
    await waitFor(async () =>
      expect((await getMealTypes()).find((m) => m.id === 'snack')?.color).toBe('sky'),
    );
    expect(await screen.findByLabelText('הצבע של „נשנוש”: תכלת')).toBe(document.activeElement);
    expect(screen.queryByRole('group', { name: 'בחירת צבע ל„נשנוש”' })).toBeNull();

    fireEvent.input(screen.getByPlaceholderText('סוג ארוחה חדש'), {
      target: { value: 'ארוחת ביניים' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'הוספה' }));
    // Honey, sage, lavender and sky are taken, so the new type gets terracotta.
    await waitFor(async () =>
      expect((await getMealTypes()).at(-1)).toMatchObject({
        name: 'ארוחת ביניים',
        color: 'terracotta',
      }),
    );
  });
});
