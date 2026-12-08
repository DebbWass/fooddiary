import { useEffect, useRef, useState } from 'preact/hooks';
import type { Activity, Entry, MealType } from '../types';
import { useI18n } from '../i18n/i18n';
import { searchEntries } from '../data/entries';
import { searchActivities } from '../data/activities';
import { useAsync } from '../hooks';
import { startOfDay } from '../utils/dates';
import { EntryList } from './EntryList';
import { ActivityList } from './ActivityList';
import { Icon } from './Icon';

/** Simple free-text search (FR-006); also in activities when they are switched on (FR-010). */
export function SearchView(props: {
  mealTypes: MealType[];
  dataVersion: number;
  onEdit: (entry: Entry) => void;
  searchActivities: boolean;
  onEditActivity: (activity: Activity) => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(query.trim()), 200);
    return () => clearTimeout(id);
  }, [query]);

  const found = useAsync(
    async () => ({
      entries: await searchEntries(debounced),
      activities: props.searchActivities ? await searchActivities(debounced) : [],
    }),
    [debounced, props.dataVersion, props.searchActivities],
  );
  const results = found && [...found.entries, ...found.activities];

  // Group newest day first; items inside a day ascending (the lists sort).
  const groups = new Map<number, { entries: Entry[]; activities: Activity[] }>();
  const groupOf = (time: number) => {
    const day = startOfDay(time);
    const group = groups.get(day) ?? { entries: [], activities: [] };
    groups.set(day, group);
    return group;
  };
  for (const entry of found?.entries ?? []) groupOf(entry.eatenAt).entries.push(entry);
  for (const activity of found?.activities ?? [])
    groupOf(activity.doneAt).activities.push(activity);

  return (
    <section class="search" aria-labelledby="search-title">
      <h2 id="search-title" class="visually-hidden">
        {t('searchTitle')}
      </h2>
      <div class="search-box card">
        <Icon name="search" size={20} />
        <label class="visually-hidden" for="search-input">
          {t('searchPlaceholder')}
        </label>
        <input
          id="search-input"
          ref={inputRef}
          type="search"
          class="search-input"
          dir={query ? 'auto' : undefined}
          enterkeyhint="search"
          placeholder={t('searchPlaceholder')}
          value={query}
          onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
        />
      </div>

      <div aria-live="polite">
        {!debounced && <p class="empty">{t('searchHint')}</p>}
        {debounced && results && results.length === 0 && (
          <p class="empty">{t('searchNoResults', { query: debounced })}</p>
        )}
        {debounced && results && results.length > 0 && (
          <p class="muted result-count">
            {results.length === 1
              ? t('searchResultOne')
              : t('searchResultCount', { count: results.length })}
          </p>
        )}
      </div>

      {debounced &&
        [...groups.entries()]
          .sort(([a], [b]) => b - a)
          .map(([day, group]) => (
            <section key={day} class="search-group">
              <h3 class="group-title">{i18n.formatDay(day)}</h3>
              <EntryList
                entries={group.entries}
                mealTypes={props.mealTypes}
                onEdit={props.onEdit}
              />
              <ActivityList activities={group.activities} onEdit={props.onEditActivity} />
            </section>
          ))}
    </section>
  );
}
