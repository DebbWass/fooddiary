import type { Activity, Entry, MealColor, MealType, WeightRecord } from '../types';
import type { I18n } from '../i18n/i18n';
import { activityDetails } from '../components/ActivityList';
import { downloadBlob } from './backup';
import { addDays } from './dates';
import { dayItems, groupEntriesByDay } from './pdfExport';
import { textDirection, type Block, type HeadPart } from './pdfLayout';
import { MEAL_COLOR_VALUES, resolveMealColors } from './mealColors';
import { renderBlocksToPdf } from './pdfRender';

export interface DiaryPdfContent {
  entries: Entry[];
  activities: Activity[];
  weights: WeightRecord[];
  mealTypes: MealType[];
  i18n: I18n;
  /** Selected range, or null for "all entries". */
  range: { start: number; end: number } | null;
  now: number;
}

/**
 * The diary as layout blocks: a header, then each day (oldest first) with its weight,
 * food entries and activities ordered by time.
 */
export function buildDiaryBlocks(content: DiaryPdfContent): Block[] {
  const { i18n, entries, activities, weights } = content;
  const { t } = i18n;
  const dir = i18n.dir;
  const mealById = new Map(content.mealTypes.map((m) => [m.id, i18n.mealTypeName(m)]));
  const mealColors = resolveMealColors(content.mealTypes);
  const groups = groupEntriesByDay(entries, activities, weights);
  const count = entries.length + activities.length + weights.length;
  const first = content.range?.start ?? groups[0]?.day ?? content.now;
  const last = content.range ? addDays(content.range.end, -1) : (groups.at(-1)?.day ?? content.now);
  const rangeText =
    first === last
      ? i18n.formatFullDate(first)
      : t('pdfRangeText', { from: i18n.formatFullDate(first), to: i18n.formatFullDate(last) });
  const countText = count === 1 ? t('pdfEntryOne') : t('pdfEntryCount', { count });

  // User-entered text gets its own direction, like dir="auto" in the app.
  const userText = (text: string) => ({
    text,
    style: 'text' as const,
    dir: textDirection(text, dir),
  });

  const blocks: Block[] = [
    {
      paragraphs: [
        { text: t('appTitle'), style: 'title' },
        { text: rangeText, style: 'text' },
        {
          text: `${countText} · ${t('pdfCreatedOn', { date: i18n.formatFullDate(content.now) })}`,
          style: 'muted',
        },
      ],
      rule: 'accent',
      spaceAfter: 6,
    },
  ];

  for (const group of groups) {
    blocks.push({
      paragraphs: [{ text: i18n.formatFullDate(group.day), style: 'day' }],
      spaceBefore: 12,
      spaceAfter: 4,
      keepWithNext: true,
    });
    if (group.weight) {
      const { kg, note } = group.weight;
      const weightText = t('exportWeight', { kg: i18n.formatKg(kg) });
      blocks.push({
        paragraphs: [{ text: note ? `${weightText} · ${note}` : weightText, style: 'strong' }],
        padding: 4,
        rule: 'thin',
      });
    }
    for (const item of dayItems(group)) {
      if (item.kind === 'activity') {
        const { activity } = item;
        const details = activityDetails(activity, i18n);
        blocks.push({
          head: [
            { text: i18n.formatTime(activity.doneAt), style: 'time' },
            { text: t('activityTitle'), style: 'meal' },
          ],
          paragraphs: [
            userText(activity.text),
            ...(details ? [{ text: details, style: 'muted' as const }] : []),
          ],
          padding: 5,
          rule: 'thin',
        });
        continue;
      }
      const { entry } = item;
      const meal = entry.mealTypeId ? mealById.get(entry.mealTypeId) : undefined;
      const scales: string[] = [];
      if (entry.hungerBefore) scales.push(t('exportHunger', { value: entry.hungerBefore }));
      if (entry.fullnessAfter) scales.push(t('exportFullness', { value: entry.fullnessAfter }));
      blocks.push({
        head: [
          { text: i18n.formatTime(entry.eatenAt), style: 'time' },
          ...(meal ? [mealHead(meal, mealColors.get(entry.mealTypeId!))] : []),
        ],
        paragraphs: [
          userText(entry.text),
          ...(scales.length ? [{ text: scales.join(' · '), style: 'muted' as const }] : []),
          ...(entry.note
            ? [{ text: `${t('noteLabel')}: ${entry.note}`, style: 'text' as const }]
            : []),
        ],
        photoId: entry.photo ? entry.id : undefined,
        padding: 5,
        rule: 'thin',
      });
    }
  }
  return blocks;
}

/** Creates the diary PDF file on the device. */
export async function createDiaryPdf(
  content: DiaryPdfContent & { fileTitle: string; isCancelled?: () => boolean },
): Promise<File> {
  const photos = new Map<string, Blob>();
  for (const entry of content.entries) if (entry.photo) photos.set(entry.id, entry.photo);
  const pdf = await renderBlocksToPdf(buildDiaryBlocks(content), {
    dir: content.i18n.dir,
    title: content.fileTitle,
    photos,
    isCancelled: content.isCancelled,
  });
  return new File([pdf], `${content.fileTitle}.pdf`, { type: 'application/pdf' });
}

/**
 * Hands the PDF to the user: the share sheet on phones and tablets (save to Files,
 * send by WhatsApp or mail), otherwise a normal download.
 * The share sheet must open directly in the tap, so call this synchronously from it.
 */
export async function deliverPdf(file: File): Promise<void> {
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  if (coarse && typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      // The user closed the share sheet.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  downloadBlob(file, file.name);
}

/** The meal type as a label in its colour (CR-005). */
function mealHead(text: string, color: MealColor | undefined): HeadPart {
  if (!color) return { text, style: 'meal' };
  const values = MEAL_COLOR_VALUES[color];
  return { text, style: 'meal', color: values.text, background: values.background };
}
