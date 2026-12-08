import type { Activity, Entry, Features, MealType, WeightRecord } from '../types';
import { useI18n } from '../i18n/i18n';
import { getEntriesInRange } from '../data/entries';
import { getActivitiesInRange } from '../data/activities';
import { getWeight } from '../data/weights';
import { useAsync } from '../hooks';
import { addDays, startOfDay, toDateInputValue } from '../utils/dates';
import { QuickAdd } from './QuickAdd';
import { EntryList } from './EntryList';
import { ActivityList } from './ActivityList';
import { Icon } from './Icon';

/**
 * Main screen: quick add + one day of entries (FR-001, FR-004), and, when switched on,
 * the day's activities (FR-010) and weight (FR-011).
 */
export function DayView(props: {
  day: number;
  onDayChange: (day: number) => void;
  mealTypes: MealType[];
  dataVersion: number;
  onDataChanged: () => void;
  onEdit: (entry: Entry) => void;
  onOpenCalendar: () => void;
  onMessage: (message: string) => void;
  features: Features;
  onEditActivity: (activity: Activity | undefined, day: number) => void;
  onEditWeight: (record: WeightRecord | undefined, date: string) => void;
  onOpenWeight: () => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const entries = useAsync(
    () => getEntriesInRange(props.day, addDays(props.day, 1)),
    [props.day, props.dataVersion],
  );
  const { activity: showActivity, weight: showWeight } = props.features;
  const activities = useAsync(
    () =>
      showActivity ? getActivitiesInRange(props.day, addDays(props.day, 1)) : Promise.resolve([]),
    [props.day, props.dataVersion, showActivity],
  );
  const date = toDateInputValue(props.day);
  const weight = useAsync(
    () => (showWeight ? getWeight(date) : Promise.resolve(undefined)),
    [date, props.dataVersion, showWeight],
  );
  const nothingElse = !activities?.length && !weight;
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
            emptyText={nothingElse ? t('emptyDay') : undefined}
          />
        )}
      </section>

      {showActivity && (
        <section class="tracker-section" aria-labelledby="activity-section-title">
          <div class="tracker-head">
            <h2 id="activity-section-title" class="tracker-title">
              <Icon name="activity" size={20} />
              {t('activityTitle')}
            </h2>
            <button
              type="button"
              class="button button-quiet"
              onClick={() => props.onEditActivity(undefined, props.day)}
            >
              <Icon name="plus" size={18} />
              {t('activityAdd')}
            </button>
          </div>
          {activities && (
            <ActivityList
              activities={activities}
              onEdit={(activity) => props.onEditActivity(activity, props.day)}
            />
          )}
        </section>
      )}

      {showWeight && (
        <section class="tracker-section" aria-labelledby="weight-section-title">
          <div class="tracker-head">
            <h2 id="weight-section-title" class="tracker-title">
              <Icon name="scale" size={20} />
              {t('weightTitle')}
            </h2>
            <button type="button" class="button button-quiet" onClick={props.onOpenWeight}>
              <Icon name="chart" size={18} />
              {t('weightGraph')}
            </button>
          </div>
          {weight ? (
            <button
              type="button"
              class="card weight-day"
              onClick={() => props.onEditWeight(weight, date)}
            >
              <span class="weight-value">{i18n.formatWeight(weight.kg)}</span>
              {weight.note && (
                <span class="weight-note" dir="auto">
                  {weight.note}
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              class="button button-secondary tracker-add"
              onClick={() => props.onEditWeight(undefined, date)}
            >
              <Icon name="plus" size={18} />
              {t('weightAdd')}
            </button>
          )}
        </section>
      )}
    </>
  );
}
