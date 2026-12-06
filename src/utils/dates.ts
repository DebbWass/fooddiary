/**
 * Local-time date helpers. A "day" is represented by the epoch ms of its local midnight.
 */

export function startOfDay(time: number): number {
  const d = new Date(time);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Adds whole calendar days (DST-safe because it works on local date parts). */
export function addDays(dayStart: number, days: number): number {
  const d = new Date(dayStart);
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function isSameDay(a: number, b: number): boolean {
  return startOfDay(a) === startOfDay(b);
}

/** "YYYY-MM-DD" in local time. */
export function toDateInputValue(time: number): string {
  const d = new Date(time);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** "HH:MM" in local time. */
export function toTimeInputValue(time: number): string {
  const d = new Date(time);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Combines "YYYY-MM-DD" and "HH:MM" into epoch ms (local). Returns NaN on bad input. */
export function fromDateAndTime(date: string, time: string): number {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const tm = /^(\d{2}):(\d{2})$/.exec(time);
  if (!dm || !tm) return NaN;
  const d = new Date(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]), Number(tm[1]), Number(tm[2]));
  return d.getTime();
}

/** Places the time-of-day of `time` onto the given day. */
export function withTimeOfDay(dayStart: number, time: number): number {
  const t = new Date(time);
  const d = new Date(dayStart);
  d.setHours(t.getHours(), t.getMinutes(), 0, 0);
  return d.getTime();
}

export interface MonthCell {
  /** Local midnight of the day. */
  day: number;
  inMonth: boolean;
}

/** First day of the month containing `time` (local midnight). */
export function startOfMonth(time: number): number {
  const d = new Date(time);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

export function addMonths(monthStart: number, months: number): number {
  const d = new Date(monthStart);
  return new Date(d.getFullYear(), d.getMonth() + months, 1).getTime();
}

/**
 * Calendar grid for a month: whole weeks starting on `weekStartsOn` (0 = Sunday),
 * including leading/trailing days of adjacent months.
 */
export function monthGrid(monthStart: number, weekStartsOn = 0): MonthCell[] {
  const first = new Date(monthStart);
  const month = first.getMonth();
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  let cursor = addDays(first.getTime(), -lead);
  const cells: MonthCell[] = [];
  do {
    for (let i = 0; i < 7; i++) {
      cells.push({ day: cursor, inMonth: new Date(cursor).getMonth() === month });
      cursor = addDays(cursor, 1);
    }
  } while (new Date(cursor).getMonth() === month);
  return cells;
}
