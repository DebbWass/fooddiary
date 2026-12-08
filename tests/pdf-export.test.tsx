import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { App } from '../src/app';
import { addEntry } from '../src/data/entries';
import { groupEntriesByDay, pdfFileTitle, resolveDateRange } from '../src/utils/pdfExport';
import { toDateInputValue } from '../src/utils/dates';
import type { Entry } from '../src/types';

const at = (y: number, m: number, d: number, h = 12, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();

const entry = (id: string, eatenAt: number): Entry => ({
  id,
  text: id,
  eatenAt,
  createdAt: 1,
  updatedAt: 1,
});

describe('pdf export helpers', () => {
  it('resolves an inclusive date range to [start, next midnight)', () => {
    expect(resolveDateRange('2026-12-01', '2026-12-06')).toEqual({
      ok: true,
      start: at(2026, 12, 1, 0),
      end: at(2026, 12, 7, 0),
    });
    expect(resolveDateRange('2026-12-06', '2026-12-06')).toEqual({
      ok: true,
      start: at(2026, 12, 6, 0),
      end: at(2026, 12, 7, 0),
    });
  });

  it('rejects missing dates and a start after the end', () => {
    expect(resolveDateRange('', '2026-12-06')).toEqual({ ok: false, error: 'missingDates' });
    expect(resolveDateRange('2026-12-07', '2026-12-06')).toEqual({
      ok: false,
      error: 'invalidRange',
    });
  });

  it('groups entries by day, oldest first', () => {
    const groups = groupEntriesByDay([
      entry('c', at(2026, 12, 2, 9)),
      entry('a', at(2026, 12, 1, 20)),
      entry('b', at(2026, 12, 1, 8)),
    ]);
    expect(groups.map((g) => g.entries.map((e) => e.id))).toEqual([['b', 'a'], ['c']]);
    expect(groups[0]!.day).toBe(at(2026, 12, 1, 0));
  });

  it('builds ASCII file titles', () => {
    const now = at(2026, 12, 6);
    expect(pdfFileTitle(null, now)).toBe('food-diary-all-2026-12-06');
    expect(pdfFileTitle({ start: at(2026, 12, 1, 0), end: at(2026, 12, 7, 0) })).toBe(
      'food-diary-2026-12-01-to-2026-12-06',
    );
    expect(pdfFileTitle({ start: at(2026, 12, 6, 0), end: at(2026, 12, 7, 0) })).toBe(
      'food-diary-2026-12-06',
    );
  });
});

describe('pdf export in settings', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.querySelectorAll('.print-root').forEach((el) => el.remove());
  });

  const openSettings = async () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('הגדרות'));
    await screen.findByText('ייצוא ל-PDF');
  };

  /**
   * Waits until the print document for the current selection is ready: it contains `text`
   * and not `absent` (so an older document for another selection does not count).
   */
  const waitForPrepared = async (text: string, absent?: string) => {
    await waitFor(() => {
      const roots = document.querySelectorAll('.print-root');
      expect(roots.length).toBe(1);
      expect(roots[0]!.textContent).toContain(text);
      if (absent) expect(roots[0]!.textContent).not.toContain(absent);
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
  };

  it('shows a message when there is nothing to export', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await openSettings();
    fireEvent.click(screen.getByText('יצירת PDF'));
    expect(await screen.findByText('עדיין אין רשומות לייצוא.')).toBeTruthy();
    expect(print).not.toHaveBeenCalled();
  });

  it('prints all entries within the tap itself (iPhone Safari), then cleans up', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await addEntry({ text: 'שקשוקה', eatenAt: at(2026, 11, 3, 9), hungerBefore: 4 });
    await addEntry({ text: 'Pasta', eatenAt: at(2026, 12, 5, 19), note: 'עם חברים' });
    await openSettings();
    await waitForPrepared('Pasta');
    fireEvent.click(screen.getByText('יצירת PDF'));

    // Synchronous: nothing may be awaited between the tap and window.print() (BUG-008).
    expect(print).toHaveBeenCalledTimes(1);
    const root = document.querySelector('.print-root')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(root.textContent).toContain('שקשוקה');
    expect(root.textContent).toContain('Pasta');
    expect(root.textContent).toContain('רעב לפני: 4/5');
    expect(root.textContent).toContain('עם חברים');
    expect(root.textContent).toContain('2 רשומות');
    expect(document.title).toMatch(/^food-diary-all-\d{4}-\d{2}-\d{2}$/);

    window.dispatchEvent(new Event('afterprint'));
    expect(document.title).not.toMatch(/^food-diary/);

    // Leaving the settings screen removes the print document.
    fireEvent.click(screen.getByLabelText('חזרה ליומן'));
    await waitFor(() => expect(document.querySelector('.print-root')).toBeNull());
  });

  it('still prints when tapped before the document is ready', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await addEntry({ text: 'early', eatenAt: at(2026, 12, 5, 19) });
    await openSettings();
    fireEvent.click(screen.getByText('יצירת PDF'));
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    await waitForPrepared('early');
    window.dispatchEvent(new Event('afterprint'));
  });

  it('exports only the chosen date range', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await addEntry({ text: 'inside', eatenAt: at(2026, 12, 2, 13) });
    await addEntry({ text: 'outside', eatenAt: at(2026, 12, 9, 13) });
    await openSettings();
    fireEvent.click(screen.getByText('טווח תאריכים'));
    fireEvent.input(screen.getByLabelText('מתאריך'), { target: { value: '2026-12-01' } });
    fireEvent.input(screen.getByLabelText('עד תאריך'), { target: { value: '2026-12-08' } });
    await waitForPrepared('inside', 'outside');
    fireEvent.click(screen.getByText('יצירת PDF'));

    expect(print).toHaveBeenCalledTimes(1);
    const root = document.querySelector('.print-root')!;
    expect(root.textContent).toContain('inside');
    expect(root.textContent).not.toContain('outside');
    expect(root.textContent).toContain('רשומה אחת');
    expect(document.title).toBe('food-diary-2026-12-01-to-2026-12-08');
    window.dispatchEvent(new Event('afterprint'));
  });

  it('validates the date range', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await openSettings();
    fireEvent.click(screen.getByText('טווח תאריכים'));
    const from = screen.getByLabelText('מתאריך') as HTMLInputElement;
    expect(from.value).toBe(toDateInputValue(Date.now() - 6 * 86_400_000));
    fireEvent.input(from, { target: { value: '2026-12-10' } });
    fireEvent.input(screen.getByLabelText('עד תאריך'), { target: { value: '2026-12-01' } });
    fireEvent.click(screen.getByText('יצירת PDF'));
    expect(await screen.findByText('תאריך ההתחלה מאוחר מתאריך הסיום.')).toBeTruthy();

    fireEvent.input(screen.getByLabelText('עד תאריך'), { target: { value: '2026-12-20' } });
    fireEvent.click(screen.getByText('יצירת PDF'));
    expect(await screen.findByText('אין רשומות בטווח התאריכים הזה.')).toBeTruthy();
    expect(print).not.toHaveBeenCalled();
  });
});
