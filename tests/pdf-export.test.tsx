import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { App } from '../src/app';
import { addEntry } from '../src/data/entries';
import { groupEntriesByDay, pdfFileTitle, resolveDateRange } from '../src/utils/pdfExport';
import { renderBlocksToPdf } from '../src/utils/pdfRender';
import { lastPdfText } from './pdf-helpers';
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
  const share = vi.fn(async (_data: ShareData) => undefined);

  /** Makes the browser look like a phone that can share files (iPhone Safari). */
  const pretendPhone = () => {
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    Object.defineProperty(window, 'matchMedia', {
      value: (query: string) => ({ matches: query === '(pointer: coarse)' }),
      configurable: true,
    });
  };

  afterEach(() => {
    vi.restoreAllMocks();
    share.mockClear();
    for (const key of ['share', 'canShare'] as const) Reflect.deleteProperty(navigator, key);
    Reflect.deleteProperty(window, 'matchMedia');
  });

  const openSettings = async () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('הגדרות'));
    await screen.findByText('ייצוא ל-PDF');
  };

  const pdfButton = () => screen.getByText(/יצירת PDF|הקובץ בהכנה/).closest('button')!;

  /**
   * Waits until the PDF for the current selection is ready: the button is enabled and the
   * file holds `text` and not `absent` (so a file for an older selection does not count).
   */
  const waitForPdf = async (text?: string, absent?: string) => {
    await waitFor(() => {
      if (text) expect(lastPdfText()).toContain(text);
      if (absent) expect(lastPdfText()).not.toContain(absent);
      expect(pdfButton().disabled).toBe(false);
      expect(pdfButton().textContent).toContain('יצירת PDF');
    });
  };

  it('shows a message when there is nothing to export', async () => {
    pretendPhone();
    await openSettings();
    await waitForPdf();
    fireEvent.click(pdfButton());
    expect(await screen.findByText('עדיין אין רשומות לייצוא.')).toBeTruthy();
    expect(share).not.toHaveBeenCalled();
    expect(renderBlocksToPdf).not.toHaveBeenCalled();
  });

  it('opens the share sheet within the tap itself on a phone (BUG-011)', async () => {
    pretendPhone();
    await addEntry({ text: 'שקשוקה', eatenAt: at(2026, 11, 3, 9), hungerBefore: 4 });
    await addEntry({ text: 'Pasta', eatenAt: at(2026, 12, 5, 19), note: 'עם חברים' });
    await openSettings();
    await waitForPdf('Pasta');
    fireEvent.click(pdfButton());

    // Synchronous: nothing may be awaited between the tap and navigator.share().
    expect(share).toHaveBeenCalledTimes(1);
    const file = share.mock.calls[0]![0].files![0]!;
    expect(file.name).toMatch(/^food-diary-all-\d{4}-\d{2}-\d{2}\.pdf$/);
    expect(file.type).toBe('application/pdf');

    const text = lastPdfText();
    expect(text).toContain('שקשוקה');
    expect(text).toContain('רעב לפני: 4/5');
    expect(text).toContain('הערה / תחושה: עם חברים');
    expect(text).toContain('2 רשומות');
    expect(vi.mocked(renderBlocksToPdf).mock.calls.at(-1)![1].dir).toBe('rtl');
  });

  it('downloads the file on a computer', async () => {
    const createObjectURL = vi.fn((_blob: Blob) => 'blob:pdf');
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: () => undefined, configurable: true });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    await addEntry({ text: 'Toast', eatenAt: at(2026, 12, 5, 8) });
    await openSettings();
    await waitForPdf('Toast');
    fireEvent.click(pdfButton());
    await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    const file = createObjectURL.mock.calls[0]![0] as File;
    expect(file.name).toMatch(/\.pdf$/);
    Reflect.deleteProperty(URL, 'createObjectURL');
    Reflect.deleteProperty(URL, 'revokeObjectURL');
  });

  it('disables the button while the file is being created', async () => {
    let finish: (blob: Blob) => void = () => undefined;
    vi.mocked(renderBlocksToPdf).mockImplementationOnce(
      () => new Promise<Blob>((resolve) => (finish = resolve)),
    );
    await addEntry({ text: 'slow', eatenAt: at(2026, 12, 5, 19) });
    await openSettings();
    await waitFor(() => expect(renderBlocksToPdf).toHaveBeenCalled());
    expect(pdfButton().disabled).toBe(true);
    expect(pdfButton().textContent).toContain('הקובץ בהכנה…');
    finish(new Blob(['%PDF-1.4']));
    await waitForPdf('slow');
  });

  it('exports only the chosen date range', async () => {
    pretendPhone();
    await addEntry({ text: 'inside', eatenAt: at(2026, 12, 2, 13) });
    await addEntry({ text: 'outside', eatenAt: at(2026, 12, 9, 13) });
    await openSettings();
    fireEvent.click(screen.getByText('טווח תאריכים'));
    fireEvent.input(screen.getByLabelText('מתאריך'), { target: { value: '2026-12-01' } });
    fireEvent.input(screen.getByLabelText('עד תאריך'), { target: { value: '2026-12-08' } });
    await waitForPdf('inside', 'outside');
    expect(lastPdfText()).toContain('רשומה אחת');
    fireEvent.click(pdfButton());
    expect(share.mock.calls[0]![0].files![0]!.name).toBe('food-diary-2026-12-01-to-2026-12-08.pdf');
  });

  it('validates the date range', async () => {
    pretendPhone();
    await openSettings();
    fireEvent.click(screen.getByText('טווח תאריכים'));
    const from = screen.getByLabelText('מתאריך') as HTMLInputElement;
    expect(from.value).toBe(toDateInputValue(Date.now() - 6 * 86_400_000));
    fireEvent.input(from, { target: { value: '2026-12-10' } });
    fireEvent.input(screen.getByLabelText('עד תאריך'), { target: { value: '2026-12-01' } });
    fireEvent.click(pdfButton());
    expect(await screen.findByText('תאריך ההתחלה מאוחר מתאריך הסיום.')).toBeTruthy();

    fireEvent.input(screen.getByLabelText('עד תאריך'), { target: { value: '2026-12-20' } });
    await waitForPdf();
    fireEvent.click(pdfButton());
    expect(await screen.findByText('אין רשומות בטווח התאריכים הזה.')).toBeTruthy();
    expect(share).not.toHaveBeenCalled();
  });
});
