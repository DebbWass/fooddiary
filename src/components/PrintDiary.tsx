import { render } from 'preact';
import type { Activity, Entry, MealType, WeightRecord } from '../types';
import type { I18n } from '../i18n/i18n';
import { addDays } from '../utils/dates';
import { dayItems, groupEntriesByDay } from '../utils/pdfExport';
import { activityDetails } from './ActivityList';

const PRINT_ROOT_CLASS = 'print-root';

/**
 * Printable diary: grouped by day, oldest first; with activities and weights when given.
 * Only visible when printing (see app.css).
 */
export function PrintDiary(props: {
  entries: Entry[];
  activities: Activity[];
  weights: WeightRecord[];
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
  const groups = groupEntriesByDay(entries, props.activities, props.weights);
  const count = entries.length + props.activities.length + props.weights.length;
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
          {count === 1 ? t('pdfEntryOne') : t('pdfEntryCount', { count })}
          {' · '}
          {t('pdfCreatedOn', { date: i18n.formatFullDate(props.now) })}
        </p>
      </header>

      {groups.map((group) => (
        <section key={group.day} class="print-day">
          <h2>{i18n.formatFullDate(group.day)}</h2>
          {group.weight && (
            <p class="print-weight">
              {t('exportWeight', { kg: i18n.formatKg(group.weight.kg) })}
              {group.weight.note && (
                <>
                  {' · '}
                  <span dir="auto">{group.weight.note}</span>
                </>
              )}
            </p>
          )}
          {dayItems(group).map((item) => {
            if (item.kind === 'activity') {
              const { activity } = item;
              const details = activityDetails(activity, i18n);
              return (
                <article key={activity.id} class="print-entry">
                  <div class="print-entry-main">
                    <p class="print-entry-head">
                      <span class="print-time">{i18n.formatTime(activity.doneAt)}</span>
                      <span class="print-meal">{t('activityTitle')}</span>
                    </p>
                    <p class="print-text" dir="auto">
                      {activity.text}
                    </p>
                    {details && <p class="print-muted">{details}</p>}
                  </div>
                </article>
              );
            }
            const { entry } = item;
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

/** A diary document rendered ahead of time, ready to print on the next tap. */
export interface PreparedPrint {
  entryCount: number;
  /**
   * Opens the print dialog. Synchronous on purpose: iPhone/iPad Safari only opens it
   * when window.print() runs directly inside the tap, with nothing awaited before it.
   */
  print: () => void;
  /** Removes the document, frees the photo URLs and restores the page title. */
  dispose: () => void;
}

/**
 * Renders the diary into a hidden, print-only container and waits for its photos,
 * so that a later tap can call print() at once. Everything happens on the device; no network.
 */
export async function preparePrintDiary(options: {
  entries: Entry[];
  activities?: Activity[];
  weights?: WeightRecord[];
  mealTypes: MealType[];
  i18n: I18n;
  range: { start: number; end: number } | null;
  fileTitle: string;
}): Promise<PreparedPrint> {
  const photoUrls = new Map<string, string>();
  for (const entry of options.entries)
    if (entry.photo) photoUrls.set(entry.id, URL.createObjectURL(entry.photo));

  const root = document.createElement('div');
  root.className = PRINT_ROOT_CLASS;
  root.lang = options.i18n.language;
  root.dir = options.i18n.dir;
  document.body.appendChild(root);
  const activities = options.activities ?? [];
  const weights = options.weights ?? [];
  render(
    <PrintDiary
      entries={options.entries}
      activities={activities}
      weights={weights}
      mealTypes={options.mealTypes}
      i18n={options.i18n}
      range={options.range}
      photoUrls={photoUrls}
      now={Date.now()}
    />,
    root,
  );

  let previousTitle: string | null = null;
  const restoreTitle = () => {
    window.removeEventListener('afterprint', restoreTitle);
    if (previousTitle !== null) document.title = previousTitle;
    previousTitle = null;
  };
  let disposed = false;

  await imagesLoaded(root);

  return {
    entryCount: options.entries.length + activities.length + weights.length,
    print: () => {
      if (disposed) return;
      if (previousTitle === null) previousTitle = document.title;
      // Browsers suggest the page title as the PDF file name.
      document.title = options.fileTitle;
      window.addEventListener('afterprint', restoreTitle);
      window.print();
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      restoreTitle();
      render(null, root);
      root.remove();
      for (const url of photoUrls.values()) URL.revokeObjectURL(url);
    },
  };
}
