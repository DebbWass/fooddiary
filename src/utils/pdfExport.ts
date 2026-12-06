import type { Entry } from '../types';
import { addDays, fromDateAndTime, startOfDay, toDateInputValue } from './dates';

/** Which entries go into the PDF export (FR-009). */
export type PdfRangeMode = 'all' | 'range';

export type RangeResult =
  { ok: true; start: number; end: number } | { ok: false; error: 'missingDates' | 'invalidRange' };

/**
 * Converts the "from" and "to" date inputs ("YYYY-MM-DD", both inclusive) into
 * a half-open time range [start, end) in local time.
 */
export function resolveDateRange(from: string, to: string): RangeResult {
  const start = fromDateAndTime(from, '00:00');
  const lastDay = fromDateAndTime(to, '00:00');
  if (!Number.isFinite(start) || !Number.isFinite(lastDay))
    return { ok: false, error: 'missingDates' };
  if (start > lastDay) return { ok: false, error: 'invalidRange' };
  return { ok: true, start, end: addDays(lastDay, 1) };
}

export interface DayGroup {
  /** Local midnight of the day. */
  day: number;
  entries: Entry[];
}

/** Groups entries by local day, oldest day and oldest entry first. */
export function groupEntriesByDay(entries: Entry[]): DayGroup[] {
  const sorted = [...entries].sort((a, b) => a.eatenAt - b.eatenAt || a.createdAt - b.createdAt);
  const groups: DayGroup[] = [];
  for (const entry of sorted) {
    const day = startOfDay(entry.eatenAt);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.entries.push(entry);
    else groups.push({ day, entries: [entry] });
  }
  return groups;
}

/**
 * Browsers suggest the document title as the PDF file name, so it is set to this
 * while printing. ASCII only, like the backup file names.
 */
export function pdfFileTitle(
  range: { start: number; end: number } | null,
  now = Date.now(),
): string {
  if (!range) return `food-diary-all-${toDateInputValue(now)}`;
  const from = toDateInputValue(range.start);
  const to = toDateInputValue(addDays(range.end, -1));
  return from === to ? `food-diary-${from}` : `food-diary-${from}-to-${to}`;
}
