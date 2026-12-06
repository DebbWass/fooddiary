import type { Entry, MealType } from '../types';
import { useI18n } from '../i18n/i18n';
import { getEntriesInRange } from '../data/entries';
import { useAsync } from '../hooks';
import { addDays, startOfDay } from '../utils/dates';
import { QuickAdd } from './QuickAdd';
import { EntryList } from './EntryList';
import { Icon } from './Icon';

/** Main screen: quick add + one day of entries (FR-001, FR-004). */
export function DayView(props: {
  day: number;
  onDayChange: (day: number) => void;
  mealTypes: MealType[];
  dataVersion: number;
  onDataChanged: () => void;
  onEdit: (entry: Entry) => void;
  onOpenCalendar: () => void;
  onMessage: (message: string) => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const entries = useAsync(
    () => getEntriesInRange(props.day, addDays(props.day, 1)),
    [props.day, props.dataVersion],
  );
  const today = startOfDay(Date.now());
  const isToday = props.day === today;
  const relative = i18n.relativeDayName(props.day);

  return (
    <>
      <QuickAdd
        day={props.day}
        mealTypes={props.mealTypes}
        onSaved={props.onDataChanged}
        onMessage={props.onMessage}
      />

      <section aria-labelledby="day-title">
        <div class="day-nav">
          <button
            type="button"
            class="icon-button"
            aria-label={t('previousDay')}
            title={t('previousDay')}
            onClick={() => props.onDayChange(addDays(props.day, -1))}
          >
            <Icon name="chevronStart" class="flip-rtl" />
          </button>
          <h2 id="day-title" class="day-title-heading">
            <button
              type="button"
              class="day-title-button day-title"
              onClick={props.onOpenCalendar}
              title={t('openCalendar')}
            >
              {relative && (
                <span class="day-relative">
                  {relative}
                  <span class="visually-hidden">, </span>
                </span>
              )}
              <span>{i18n.formatDay(props.day)}</span>
            </button>
          </h2>
          <button
            type="button"
            class="icon-button"
            aria-label={t('nextDay')}
            title={t('nextDay')}
            onClick={() => props.onDayChange(addDays(props.day, 1))}
          >
            <Icon name="chevronEnd" class="flip-rtl" />
          </button>
        </div>
        {!isToday && (
          <div class="center">
            <button
              type="button"
              class="button button-quiet"
              onClick={() => props.onDayChange(today)}
            >
              {t('goToToday')}
            </button>
          </div>
        )}
        {entries && (
          <EntryList
            entries={entries}
            mealTypes={props.mealTypes}
            onEdit={props.onEdit}
            emptyText={t('emptyDay')}
          />
        )}
      </section>
    </>
  );
}
