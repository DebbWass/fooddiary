import type { WeightRecord } from '../types';
import { addDays, fromDateAndTime, startOfDay } from './dates';

/** Period shown in the weight graph (FR-011). */
export type WeightRange = 'month' | '3months' | 'year' | 'all';

const RANGE_DAYS: Record<Exclude<WeightRange, 'all'>, number> = {
  month: 30,
  '3months': 91,
  year: 365,
};

/** Local midnight of a "YYYY-MM-DD" date. */
export function dayOfDate(date: string): number {
  return fromDateAndTime(date, '00:00');
}

/**
 * The days shown for a period, both inclusive. Ends today (or at the last record, if later).
 * "all" starts at the first record.
 */
export function rangeDomain(
  range: WeightRange,
  records: WeightRecord[],
  now = Date.now(),
): { start: number; end: number } {
  const today = startOfDay(now);
  const days = records.map((r) => dayOfDate(r.date));
  const end = Math.max(today, ...days);
  if (range === 'all') return { start: days.length ? Math.min(...days) : today, end };
  return { start: addDays(today, -(RANGE_DAYS[range] - 1)), end };
}

/** Records within the domain, oldest first. */
export function recordsInDomain(
  records: WeightRecord[],
  domain: { start: number; end: number },
): WeightRecord[] {
  return records
    .filter((r) => {
      const day = dayOfDate(r.date);
      return day >= domain.start && day <= domain.end;
    })
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export interface ChartLayout {
  width: number;
  height: number;
  /** Plot area. */
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface ChartGeometry {
  points: { x: number; y: number; record: WeightRecord }[];
  /** SVG path through the points, or "" with fewer than two. */
  path: string;
  /** Horizontal guide lines with their kg value, bottom to top. */
  yTicks: { y: number; kg: number }[];
}

/**
 * Positions for a plain line chart. The vertical scale fits the data with a little room
 * (at least 2 kg), so it shows the shape without any goal or "good/bad" reference.
 */
export function chartGeometry(
  records: WeightRecord[],
  domain: { start: number; end: number },
  layout: ChartLayout,
): ChartGeometry {
  if (records.length === 0) return { points: [], path: '', yTicks: [] };
  const values = records.map((r) => r.kg);
  let lo = Math.floor(Math.min(...values) - 0.5);
  let hi = Math.ceil(Math.max(...values) + 0.5);
  if (hi - lo < 2) {
    const mid = (hi + lo) / 2;
    lo = Math.floor(mid - 1);
    hi = lo + 2;
  }
  const plotWidth = layout.right - layout.left;
  const plotHeight = layout.bottom - layout.top;
  const span = domain.end - domain.start;
  const x = (day: number) =>
    span <= 0
      ? layout.left + plotWidth / 2
      : layout.left + ((day - domain.start) / span) * plotWidth;
  const y = (kg: number) => layout.bottom - ((kg - lo) / (hi - lo)) * plotHeight;

  const points = records.map((record) => ({
    x: round(x(dayOfDate(record.date))),
    y: round(y(record.kg)),
    record,
  }));
  const path =
    points.length < 2 ? '' : points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
  const yTicks = [lo, (lo + hi) / 2, hi].map((kg) => ({ kg, y: round(y(kg)) }));
  return { points, path, yTicks };
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
