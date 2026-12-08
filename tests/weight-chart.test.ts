import { describe, expect, it } from 'vitest';
import { chartGeometry, rangeDomain, recordsInDomain } from '../src/utils/weightChart';
import { createI18n } from '../src/i18n/i18n';
import type { WeightRecord } from '../src/types';

const w = (date: string, kg: number): WeightRecord => ({ date, kg, createdAt: 1, updatedAt: 1 });
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d).getTime();
const now = new Date(2026, 11, 8, 15).getTime();
const layout = { width: 300, height: 200, left: 40, right: 290, top: 10, bottom: 170 };

describe('weight graph (FR-011)', () => {
  it('computes the period ending today; "all" starts at the first record', () => {
    expect(rangeDomain('month', [], now)).toEqual({
      start: day(2026, 11, 9),
      end: day(2026, 12, 8),
    });
    expect(rangeDomain('year', [], now).start).toBe(day(2025, 12, 9));
    const records = [w('2026-01-15', 60), w('2026-12-20', 61)];
    expect(rangeDomain('all', records, now)).toEqual({
      start: day(2026, 1, 15),
      end: day(2026, 12, 20),
    });
  });

  it('keeps only records in the period, oldest first', () => {
    const domain = { start: day(2026, 12, 1), end: day(2026, 12, 8) };
    const records = [w('2026-12-08', 3), w('2026-11-30', 1), w('2026-12-01', 2)];
    expect(recordsInDomain(records, domain).map((r) => r.kg)).toEqual([2, 3]);
  });

  it('places points in time order with a neutral scale of at least 2 kg', () => {
    const domain = { start: day(2026, 12, 1), end: day(2026, 12, 11) };
    const g = chartGeometry([w('2026-12-01', 60), w('2026-12-11', 60.4)], domain, layout);
    expect(g.points.map((p) => p.x)).toEqual([40, 290]);
    expect(g.points[1]!.y).toBeLessThan(g.points[0]!.y);
    expect(g.path).toBe(`M40 ${g.points[0]!.y} L290 ${g.points[1]!.y}`);
    const [low, , high] = g.yTicks;
    expect(high!.kg - low!.kg).toBeGreaterThanOrEqual(2);
    expect(low!.y).toBe(170);
    expect(high!.y).toBe(10);
  });

  it('draws a single point without a line, and nothing without data', () => {
    const domain = { start: day(2026, 12, 8), end: day(2026, 12, 8) };
    const one = chartGeometry([w('2026-12-08', 70)], domain, layout);
    expect(one.points).toHaveLength(1);
    expect(one.points[0]!.x).toBe(165);
    expect(one.path).toBe('');
    expect(chartGeometry([], domain, layout)).toEqual({ points: [], path: '', yTicks: [] });
  });

  it('formats weight, distance and duration in both languages', () => {
    const he = createI18n('he');
    const en = createI18n('en');
    expect(he.formatWeight(62)).toBe('62.0 ק״ג');
    expect(en.formatWeight(62.45)).toMatch(/^62\.[45] kg$/);
    expect(en.formatDistance(5.25)).toBe('5.25 km');
    expect(he.formatDistance(10)).toBe('10 ק״מ');
    expect(en.formatDuration(45)).toBe('45 min');
    expect(en.formatDuration(60)).toBe('1 h');
    expect(he.formatDuration(90)).toBe('1 שע׳ 30 דק׳');
  });
});
