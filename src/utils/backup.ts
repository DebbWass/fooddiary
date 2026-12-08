import type { Activity, Entry, Features, MealType, ScaleValue, WeightRecord } from '../types';
import {
  DEFAULT_MEAL_KEYS,
  MAX_DISTANCE_KM,
  MAX_DURATION_MIN,
  MAX_TEXT_LENGTH,
  MAX_WEIGHT_KG,
  MIN_WEIGHT_KG,
} from '../types';
import type { I18n } from '../i18n/i18n';
import { fromDateAndTime, toDateInputValue } from './dates';
import { dayItems, groupEntriesByDay } from './pdfExport';
import { isMealColor } from './mealColors';

export const BACKUP_APP_ID = 'food-diary';
/** Version 2 adds activities, weights and the optional-tracker switches (CR-003). */
export const BACKUP_VERSION = 2;

interface BackupEntry extends Omit<Entry, 'photo'> {
  /** data: URL of the photo, if any. */
  photo?: string;
}

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  settings: { mealTypes: MealType[]; features?: Partial<Features> };
  entries: BackupEntry[];
  activities?: Activity[];
  weights?: WeightRecord[];
}

/** Everything a backup holds, validated. */
export interface ParsedBackup {
  entries: Entry[];
  mealTypes: MealType[];
  activities: Activity[];
  weights: WeightRecord[];
  /** Trackers that were switched on when the backup was made. */
  features: Partial<Features>;
}

export class BackupFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupFormatError';
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([\w/+.-]+);base64,([A-Za-z0-9+/=]*)$/.exec(dataUrl);
  if (!match) throw new BackupFormatError('Invalid photo data');
  const binary = atob(match[2]!);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: match[1] });
}

export async function createBackup(
  entries: Entry[],
  mealTypes: MealType[],
  extras: { activities?: Activity[]; weights?: WeightRecord[]; features?: Features } = {},
): Promise<BackupFile> {
  const serialized: BackupEntry[] = [];
  for (const entry of entries) {
    const { photo, ...rest } = entry;
    serialized.push(photo ? { ...rest, photo: await blobToDataUrl(photo) } : rest);
  }
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    settings: extras.features ? { mealTypes, features: extras.features } : { mealTypes },
    entries: serialized,
    activities: extras.activities ?? [],
    weights: extras.weights ?? [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isScale(value: unknown): value is ScaleValue {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || (typeof value === 'string' && value.length <= MAX_TEXT_LENGTH);
}

function parseEntry(raw: unknown): Entry {
  if (!isRecord(raw)) throw new BackupFormatError('Entry is not an object');
  const { id, text, eatenAt, createdAt, updatedAt } = raw;
  if (typeof id !== 'string' || !id) throw new BackupFormatError('Bad id');
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT_LENGTH)
    throw new BackupFormatError('Bad text');
  for (const n of [eatenAt, createdAt, updatedAt])
    if (typeof n !== 'number' || !Number.isFinite(n)) throw new BackupFormatError('Bad time');
  if (!isOptionalString(raw.mealTypeId) || !isOptionalString(raw.note))
    throw new BackupFormatError('Bad optional field');
  if (raw.hungerBefore !== undefined && !isScale(raw.hungerBefore))
    throw new BackupFormatError('Bad hunger');
  if (raw.fullnessAfter !== undefined && !isScale(raw.fullnessAfter))
    throw new BackupFormatError('Bad fullness');
  if (raw.photo !== undefined && typeof raw.photo !== 'string')
    throw new BackupFormatError('Bad photo');

  const entry: Entry = {
    id,
    text,
    eatenAt: eatenAt as number,
    createdAt: createdAt as number,
    updatedAt: updatedAt as number,
  };
  if (raw.mealTypeId) entry.mealTypeId = raw.mealTypeId as string;
  if (raw.hungerBefore) entry.hungerBefore = raw.hungerBefore as ScaleValue;
  if (raw.fullnessAfter) entry.fullnessAfter = raw.fullnessAfter as ScaleValue;
  if (raw.note) entry.note = raw.note as string;
  if (raw.photo) entry.photo = dataUrlToBlob(raw.photo as string);
  return entry;
}

function isOptionalNumberIn(value: unknown, min: number, max: number): boolean {
  return (
    value === undefined ||
    (typeof value === 'number' && Number.isFinite(value) && value > min && value <= max)
  );
}

function parseActivity(raw: unknown): Activity {
  if (!isRecord(raw)) throw new BackupFormatError('Activity is not an object');
  const { id, text, doneAt, createdAt, updatedAt } = raw;
  if (typeof id !== 'string' || !id) throw new BackupFormatError('Bad activity id');
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT_LENGTH)
    throw new BackupFormatError('Bad activity text');
  for (const n of [doneAt, createdAt, updatedAt])
    if (typeof n !== 'number' || !Number.isFinite(n)) throw new BackupFormatError('Bad time');
  if (!isOptionalNumberIn(raw.durationMin, 0, MAX_DURATION_MIN))
    throw new BackupFormatError('Bad duration');
  if (!isOptionalNumberIn(raw.distanceKm, 0, MAX_DISTANCE_KM))
    throw new BackupFormatError('Bad distance');
  const activity: Activity = {
    id,
    text,
    doneAt: doneAt as number,
    createdAt: createdAt as number,
    updatedAt: updatedAt as number,
  };
  if (raw.durationMin !== undefined) activity.durationMin = raw.durationMin as number;
  if (raw.distanceKm !== undefined) activity.distanceKm = raw.distanceKm as number;
  return activity;
}

function parseWeight(raw: unknown): WeightRecord {
  if (!isRecord(raw)) throw new BackupFormatError('Weight is not an object');
  const { date, kg, createdAt, updatedAt } = raw;
  if (typeof date !== 'string' || !Number.isFinite(fromDateAndTime(date, '00:00')))
    throw new BackupFormatError('Bad weight date');
  if (typeof kg !== 'number' || !Number.isFinite(kg) || kg < MIN_WEIGHT_KG || kg > MAX_WEIGHT_KG)
    throw new BackupFormatError('Bad weight');
  for (const n of [createdAt, updatedAt])
    if (typeof n !== 'number' || !Number.isFinite(n)) throw new BackupFormatError('Bad time');
  if (!isOptionalString(raw.note)) throw new BackupFormatError('Bad weight note');
  const weight: WeightRecord = {
    date,
    kg,
    createdAt: createdAt as number,
    updatedAt: updatedAt as number,
  };
  if (raw.note) weight.note = raw.note as string;
  return weight;
}

function optionalArray(value: unknown, name: string): unknown[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new BackupFormatError(`Bad ${name}`);
  return value;
}

function parseMealType(raw: unknown): MealType {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id)
    throw new BackupFormatError('Bad meal type');
  const mealType: MealType = { id: raw.id };
  if (raw.defaultKey !== undefined) {
    if (!(DEFAULT_MEAL_KEYS as readonly unknown[]).includes(raw.defaultKey))
      throw new BackupFormatError('Bad meal type key');
    mealType.defaultKey = raw.defaultKey as MealType['defaultKey'];
  }
  if (raw.name !== undefined) {
    if (typeof raw.name !== 'string') throw new BackupFormatError('Bad meal type name');
    mealType.name = raw.name;
  }
  // An unknown colour (e.g. from a newer version) is dropped; the default colour is used.
  if (isMealColor(raw.color)) mealType.color = raw.color;
  if (!mealType.defaultKey && !mealType.name?.trim())
    throw new BackupFormatError('Meal type without a name');
  return mealType;
}

/** Validates the whole file before anything is written (NFR-010). Reads versions 1 and 2. */
export function parseBackup(json: string): ParsedBackup {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new BackupFormatError('Not JSON');
  }
  if (!isRecord(data) || data.app !== BACKUP_APP_ID) throw new BackupFormatError('Not a backup');
  if (typeof data.version !== 'number' || data.version > BACKUP_VERSION)
    throw new BackupFormatError('Unsupported version');
  if (!Array.isArray(data.entries)) throw new BackupFormatError('Missing entries');
  const settings = isRecord(data.settings) ? data.settings : {};
  const rawMealTypes = Array.isArray(settings.mealTypes) ? settings.mealTypes : [];
  const rawFeatures = isRecord(settings.features) ? settings.features : {};
  const features: Partial<Features> = {};
  if (rawFeatures.activity === true) features.activity = true;
  if (rawFeatures.weight === true) features.weight = true;
  return {
    entries: data.entries.map(parseEntry),
    mealTypes: rawMealTypes.map(parseMealType),
    activities: optionalArray(data.activities, 'activities').map(parseActivity),
    weights: optionalArray(data.weights, 'weights').map(parseWeight),
    features,
  };
}

/** Keeps all existing meal types and appends imported ones whose id is new. */
export function mergeMealTypes(existing: MealType[], imported: MealType[]): MealType[] {
  const ids = new Set(existing.map((m) => m.id));
  return [...existing, ...imported.filter((m) => !ids.has(m.id))];
}

/** Human-readable diary, grouped by day, oldest first. Activities and weights are optional. */
export function buildTextExport(
  entries: Entry[],
  mealTypes: MealType[],
  i18n: I18n,
  extras: { activities?: Activity[]; weights?: WeightRecord[] } = {},
): string {
  const mealById = new Map(mealTypes.map((m) => [m.id, i18n.mealTypeName(m)]));
  const lines: string[] = [i18n.t('appTitle'), ''];
  const groups = groupEntriesByDay(entries, extras.activities, extras.weights);
  groups.forEach((group, index) => {
    if (index > 0) lines.push('');
    lines.push(`== ${i18n.formatFullDate(group.day)} ==`);
    if (group.weight) {
      lines.push(i18n.t('exportWeight', { kg: i18n.formatKg(group.weight.kg) }));
      if (group.weight.note) lines.push(`    ${i18n.t('exportNote', { note: group.weight.note })}`);
    }
    for (const item of dayItems(group)) {
      if (item.kind === 'activity') {
        const { activity } = item;
        const details = [
          activity.durationMin ? i18n.formatDuration(activity.durationMin) : '',
          activity.distanceKm ? i18n.formatDistance(activity.distanceKm) : '',
        ].filter(Boolean);
        lines.push(
          `${i18n.formatTime(activity.doneAt)} · ${i18n.t('exportActivity', { text: activity.text })}` +
            (details.length ? ` (${details.join(' · ')})` : ''),
        );
        continue;
      }
      const { entry } = item;
      const meal = entry.mealTypeId ? mealById.get(entry.mealTypeId) : undefined;
      lines.push(`${i18n.formatTime(entry.eatenAt)}${meal ? ` · ${meal}` : ''} — ${entry.text}`);
      const details: string[] = [];
      if (entry.hungerBefore) details.push(i18n.t('exportHunger', { value: entry.hungerBefore }));
      if (entry.fullnessAfter)
        details.push(i18n.t('exportFullness', { value: entry.fullnessAfter }));
      if (entry.photo) details.push(i18n.t('exportPhoto'));
      if (details.length) lines.push(`    ${details.join(' · ')}`);
      if (entry.note) lines.push(`    ${i18n.t('exportNote', { note: entry.note })}`);
    }
  });
  return lines.join('\n') + '\n';
}

export function backupFileName(extension: 'json' | 'txt', now = Date.now()): string {
  return `food-diary-${extension === 'json' ? 'backup' : 'export'}-${toDateInputValue(now)}.${extension}`;
}

/** Triggers a download of a file generated on the device (no network involved). */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
