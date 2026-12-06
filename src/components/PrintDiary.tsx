import { render } from 'preact';
import type { Entry, MealType } from '../types';
import type { I18n } from '../i18n/i18n';
import { addDays } from '../utils/dates';
import { groupEntriesByDay } from '../utils/pdfExport';

const PRINT_ROOT_CLASS = 'print-root';

/** Printable diary: grouped by day, oldest first. Only visible when printing (see app.css). */
export function PrintDiary(props: {
  entries: Entry[];
  mealTypes: MealType[];
  i18n: I18n;
  /** Selected range, or null for "all entries". */
  range: { start: number; end: number } | null;
  photoUrls: Map<string, string>;
  now: number;
}) {
  const { i18n, entries } = props;
  const { t } = i18n;
  const mealById = new Map(props.mealTypes.map((m) => [m.id, i18n.mealTypeName(m)]));
  const groups = groupEntriesByDay(entries);
  const first = props.range?.start ?? groups[0]?.day ?? props.now;
  const last = props.range ? addDays(props.range.end, -1) : (groups.at(-1)?.day ?? props.now);
  const rangeText =
    first === last
      ? i18n.formatFullDate(first)
      : t('pdfRangeText', { from: i18n.formatFullDate(first), to: i18n.formatFullDate(last) });

  return (
    <div class="print-document">
      <header class="print-header">
        <h1>{t('appTitle')}</h1>
        <p>{rangeText}</p>
        <p class="print-muted">
          {entries.length === 1 ? t('pdfEntryOne') : t('pdfEntryCount', { count: entries.length })}
          {' · '}
          {t('pdfCreatedOn', { date: i18n.formatFullDate(props.now) })}
        </p>
      </header>

      {groups.map((group) => (
        <section key={group.day} class="print-day">
          <h2>{i18n.formatFullDate(group.day)}</h2>
          {group.entries.map((entry) => {
            const meal = entry.mealTypeId ? mealById.get(entry.mealTypeId) : undefined;
            const photoUrl = props.photoUrls.get(entry.id);
            const scales: string[] = [];
            if (entry.hungerBefore) scales.push(t('exportHunger', { value: entry.hungerBefore }));
            if (entry.fullnessAfter)
              scales.push(t('exportFullness', { value: entry.fullnessAfter }));
            return (
              <article key={entry.id} class="print-entry">
                <div class="print-entry-main">
                  <p class="print-entry-head">
                    <span class="print-time">{i18n.formatTime(entry.eatenAt)}</span>
                    {meal && <span class="print-meal">{meal}</span>}
                  </p>
                  <p class="print-text" dir="auto">
                    {entry.text}
                  </p>
                  {scales.length > 0 && <p class="print-muted">{scales.join(' · ')}</p>}
                  {entry.note && (
                    <p class="print-note">
                      <span class="print-muted">{t('noteLabel')}: </span>
                      <span dir="auto">{entry.note}</span>
                    </p>
                  )}
                </div>
                {photoUrl && <img class="print-photo" src={photoUrl} alt={t('photoAlt')} />}
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}

function imagesLoaded(root: HTMLElement): Promise<unknown> {
  const images = Array.from(root.querySelectorAll('img'));
  return Promise.all(
    images.map((img) =>
      img.complete
        ? null
        : new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          }),
    ),
  );
}

/** Removes a previous print document, if any (e.g. when "afterprint" never fired). */
let cleanupPrevious: (() => void) | null = null;

/**
 * Renders the diary into a print-only container and opens the browser's print dialog,
 * where the user picks "Save as PDF". Everything happens on the device; no network.
 */
export async function printDiary(options: {
  entries: Entry[];
  mealTypes: MealType[];
  i18n: I18n;
  range: { start: number; end: number } | null;
  fileTitle: string;
}): Promise<void> {
  cleanupPrevious?.();

  const photoUrls = new Map<string, string>();
  for (const entry of options.entries)
    if (entry.photo) photoUrls.set(entry.id, URL.createObjectURL(entry.photo));

  const root = document.createElement('div');
  root.className = PRINT_ROOT_CLASS;
  root.lang = options.i18n.language;
  root.dir = options.i18n.dir;
  document.body.appendChild(root);
  render(
    <PrintDiary
      entries={options.entries}
      mealTypes={options.mealTypes}
      i18n={options.i18n}
      range={options.range}
      photoUrls={photoUrls}
      now={Date.now()}
    />,
    root,
  );

  const previousTitle = document.title;
  const cleanup = () => {
    window.removeEventListener('afterprint', cleanup);
    render(null, root);
    root.remove();
    for (const url of photoUrls.values()) URL.revokeObjectURL(url);
    document.title = previousTitle;
    if (cleanupPrevious === cleanup) cleanupPrevious = null;
  };
  cleanupPrevious = cleanup;

  await imagesLoaded(root);
  document.title = options.fileTitle;
  window.addEventListener('afterprint', cleanup);
  window.print();
}
