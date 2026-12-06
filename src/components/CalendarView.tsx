import { useState } from 'preact/hooks';
import type { Entry, MealType } from '../types';
import { useI18n } from '../i18n/i18n';
import { getEntriesInRange } from '../data/entries';
import { useAsync } from '../hooks';
import { addDays, addMonths, monthGrid, startOfDay, startOfMonth } from '../utils/dates';
import { EntryList } from './EntryList';
import { Icon } from './Icon';

/** Month calendar: pick a date and see what was eaten (FR-004, CR-001). */
export function CalendarView(props: {
  selectedDay: number;
  onSelectDay: (day: number) => void;
  onShowInDiary: (day: number) => void;
  mealTypes: MealType[];
  dataVersion: number;
  onEdit: (entry: Entry) => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const [month, setMonth] = useState(() => startOfMonth(props.selectedDay));
  const cells = monthGrid(month, 0);
  const rangeStart = cells[0]!.day;
  const rangeEnd = addDays(cells[cells.length - 1]!.day, 1);

  const entries = useAsync(
    () => getEntriesInRange(rangeStart, rangeEnd),
    [rangeStart, rangeEnd, props.dataVersion],
  );
  const daysWithEntries = new Set((entries ?? []).map((e) => startOfDay(e.eatenAt)));
  const selectedEntries = (entries ?? []).filter(
    (e) => startOfDay(e.eatenAt) === props.selectedDay,
  );
  const today = startOfDay(Date.now());

  const select = (day: number) => {
    props.onSelectDay(day);
    if (startOfMonth(day) !== month) setMonth(startOfMonth(day));
  };

  const weeks: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <section class="calendar" aria-labelledby="calendar-month">
      <div class="month-nav">
        <button
          type="button"
          class="icon-button"
          aria-label={t('previousMonth')}
          title={t('previousMonth')}
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <Icon name="chevronStart" class="flip-rtl" />
        </button>
        <h2 id="calendar-month" class="month-title" aria-live="polite">
          {i18n.formatMonth(month)}
        </h2>
        <button
          type="button"
          class="icon-button"
          aria-label={t('nextMonth')}
          title={t('nextMonth')}
          onClick={() => setMonth(addMonths(month, 1))}
        >
          <Icon name="chevronEnd" class="flip-rtl" />
        </button>
      </div>

      <table class="month-grid card">
        <thead>
          <tr>
            {i18n.weekdays.map((w) => (
              <th key={w.long} scope="col" abbr={w.long}>
                {w.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]!.day}>
              {week.map((cell) => {
                const has = daysWithEntries.has(cell.day);
                const label = `${i18n.formatFullDate(cell.day)}${has ? `, ${t('dayHasEntries')}` : ''}`;
                return (
                  <td key={cell.day}>
                    <button
                      type="button"
                      class="day-cell"
                      data-outside={!cell.inMonth}
                      data-today={cell.day === today}
                      aria-pressed={cell.day === props.selectedDay}
                      aria-current={cell.day === today ? 'date' : undefined}
                      aria-label={label}
                      onClick={() => select(cell.day)}
                    >
                      <span aria-hidden="true">{new Date(cell.day).getDate()}</span>
                      <span class="day-dot" data-visible={has} aria-hidden="true" />
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {props.selectedDay !== today || startOfMonth(today) !== month ? (
        <div class="center">
          <button
            type="button"
            class="button button-quiet"
            onClick={() => {
              setMonth(startOfMonth(today));
              props.onSelectDay(today);
            }}
          >
            {t('goToToday')}
          </button>
        </div>
      ) : null}

      <section aria-labelledby="selected-day-title" class="selected-day">
        <div class="selected-day-head">
          <h3 id="selected-day-title" class="day-title">
            {i18n.formatDay(props.selectedDay)}
          </h3>
          <button
            type="button"
            class="button button-quiet"
            onClick={() => props.onShowInDiary(props.selectedDay)}
          >
            {t('showDay')}
          </button>
        </div>
        {entries && (
          <EntryList
            entries={selectedEntries}
            mealTypes={props.mealTypes}
            onEdit={props.onEdit}
            emptyText={t('emptyDay')}
          />
        )}
      </section>
    </section>
  );
}
