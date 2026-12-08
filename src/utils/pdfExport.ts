import type { Activity, Entry, WeightRecord } from '../types';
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
  /** Physical activities of the day (FR-010). */
  activities: Activity[];
  /** The day's weight, if recorded (FR-011). */
  weight?: WeightRecord;
}

/**
 * Groups entries, and optionally activities and weights, by local day:
 * oldest day first, and oldest item first inside a day.
 */
export function groupEntriesByDay(
  entries: Entry[],
  activities: Activity[] = [],
  weights: WeightRecord[] = [],
): DayGroup[] {
  const byDay = new Map<number, DayGroup>();
  const groupOf = (day: number) => {
    let group = byDay.get(day);
    if (!group) {
      group = { day, entries: [], activities: [] };
      byDay.set(day, group);
    }
    return group;
  };
  for (const entry of entries) groupOf(startOfDay(entry.eatenAt)).entries.push(entry);
  for (const activity of activities) groupOf(startOfDay(activity.doneAt)).activities.push(activity);
  for (const weight of weights) groupOf(fromDateAndTime(weight.date, '00:00')).weight = weight;
  const groups = [...byDay.values()].sort((a, b) => a.day - b.day);
  for (const group of groups) {
    group.entries.sort((a, b) => a.eatenAt - b.eatenAt || a.createdAt - b.createdAt);
    group.activities.sort((a, b) => a.doneAt - b.doneAt || a.createdAt - b.createdAt);
  }
  return groups;
}

/** A day's food entries and activities in one list, ordered by time. */
export type DayItem =
  | { kind: 'entry'; time: number; entry: Entry }
  | {
      kind: 'activity';
      time: number;
      activity: Activity;
    };

export function dayItems(group: DayGroup): DayItem[] {
  const items: DayItem[] = [
    ...group.entries.map((entry) => ({ kind: 'entry' as const, time: entry.eatenAt, entry })),
    ...group.activities.map((activity) => ({
      kind: 'activity' as const,
      time: activity.doneAt,
      activity,
    })),
  ];
  // Stable sort keeps entries before activities at the same minute.
  return items.sort((a, b) => a.time - b.time);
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
