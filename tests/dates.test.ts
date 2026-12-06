import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  fromDateAndTime,
  isSameDay,
  monthGrid,
  startOfDay,
  startOfMonth,
  toDateInputValue,
  toTimeInputValue,
  withTimeOfDay,
} from '../src/utils/dates';

describe('dates', () => {
  const t = new Date(2026, 11, 6, 14, 32, 10).getTime(); // 6 Dec 2026 14:32:10 local

  it('startOfDay returns local midnight', () => {
    expect(startOfDay(t)).toBe(new Date(2026, 11, 6).getTime());
  });

  it('addDays crosses month and year boundaries', () => {
    expect(addDays(new Date(2026, 11, 31).getTime(), 1)).toBe(new Date(2027, 0, 1).getTime());
    expect(addDays(new Date(2026, 2, 1).getTime(), -1)).toBe(new Date(2026, 1, 28).getTime());
  });

  it('isSameDay', () => {
    expect(isSameDay(t, startOfDay(t))).toBe(true);
    expect(isSameDay(t, addDays(startOfDay(t), 1))).toBe(false);
  });

  it('formats and parses input values', () => {
    expect(toDateInputValue(t)).toBe('2026-12-06');
    expect(toTimeInputValue(t)).toBe('14:32');
    expect(fromDateAndTime('2026-12-06', '14:32')).toBe(new Date(2026, 11, 6, 14, 32).getTime());
    expect(fromDateAndTime('bad', '14:32')).toBeNaN();
    expect(fromDateAndTime('2026-12-06', '')).toBeNaN();
  });

  it('withTimeOfDay moves a time onto another day', () => {
    const day = new Date(2026, 0, 15).getTime();
    expect(withTimeOfDay(day, t)).toBe(new Date(2026, 0, 15, 14, 32).getTime());
  });

  it('month helpers', () => {
    expect(startOfMonth(t)).toBe(new Date(2026, 11, 1).getTime());
    expect(addMonths(startOfMonth(t), 1)).toBe(new Date(2027, 0, 1).getTime());
    expect(addMonths(new Date(2026, 0, 1).getTime(), -1)).toBe(new Date(2025, 11, 1).getTime());
  });

  it('monthGrid covers whole weeks starting on Sunday', () => {
    const cells = monthGrid(new Date(2026, 11, 1).getTime(), 0); // Dec 2026 starts on Tuesday
    expect(cells.length % 7).toBe(0);
    expect(new Date(cells[0]!.day).getDay()).toBe(0);
    expect(cells[0]!.inMonth).toBe(false);
    expect(cells[2]!.day).toBe(new Date(2026, 11, 1).getTime());
    expect(cells.filter((c) => c.inMonth)).toHaveLength(31);
    expect(new Date(cells[cells.length - 1]!.day).getDay()).toBe(6);
  });

  it('monthGrid for a month starting on Sunday has no leading days', () => {
    const cells = monthGrid(new Date(2026, 1, 1).getTime(), 0); // Feb 2026 starts on Sunday
    expect(cells[0]!.inMonth).toBe(true);
    expect(cells).toHaveLength(28);
  });
});
