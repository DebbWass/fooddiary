import { useEffect, useRef, useState } from 'preact/hooks';
import type { Entry, MealType } from '../types';
import { useI18n } from '../i18n/i18n';
import { searchEntries } from '../data/entries';
import { useAsync } from '../hooks';
import { startOfDay } from '../utils/dates';
import { EntryList } from './EntryList';
import { Icon } from './Icon';

/** Simple free-text search (FR-006). */
export function SearchView(props: {
  mealTypes: MealType[];
  dataVersion: number;
  onEdit: (entry: Entry) => void;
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

  const results = useAsync(() => searchEntries(debounced), [debounced, props.dataVersion]);

  // Group newest day first; entries inside a day ascending (EntryList sorts).
  const groups = new Map<number, Entry[]>();
  for (const entry of results ?? []) {
    const day = startOfDay(entry.eatenAt);
    groups.set(day, [...(groups.get(day) ?? []), entry]);
  }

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
        [...groups.entries()].map(([day, entries]) => (
          <section key={day} class="search-group">
            <h3 class="group-title">{i18n.formatDay(day)}</h3>
            <EntryList entries={entries} mealTypes={props.mealTypes} onEdit={props.onEdit} />
          </section>
        ))}
    </section>
  );
}
