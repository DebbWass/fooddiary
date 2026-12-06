import type { Entry, MealType, ScaleValue } from '../types';
import { DEFAULT_MEAL_KEYS, MAX_TEXT_LENGTH } from '../types';
import type { I18n } from '../i18n/i18n';
import { startOfDay, toDateInputValue } from './dates';

export const BACKUP_APP_ID = 'food-diary';
export const BACKUP_VERSION = 1;

interface BackupEntry extends Omit<Entry, 'photo'> {
  /** data: URL of the photo, if any. */
  photo?: string;
}

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  settings: { mealTypes: MealType[] };
  entries: BackupEntry[];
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

export async function createBackup(entries: Entry[], mealTypes: MealType[]): Promise<BackupFile> {
  const serialized: BackupEntry[] = [];
  for (const entry of entries) {
    const { photo, ...rest } = entry;
    serialized.push(photo ? { ...rest, photo: await blobToDataUrl(photo) } : rest);
  }
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    settings: { mealTypes },
    entries: serialized,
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
  if (!mealType.defaultKey && !mealType.name?.trim())
    throw new BackupFormatError('Meal type without a name');
  return mealType;
}

/** Validates the whole file before anything is written (NFR-010). */
export function parseBackup(json: string): { entries: Entry[]; mealTypes: MealType[] } {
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
  return {
    entries: data.entries.map(parseEntry),
    mealTypes: rawMealTypes.map(parseMealType),
  };
}

/** Keeps all existing meal types and appends imported ones whose id is new. */
export function mergeMealTypes(existing: MealType[], imported: MealType[]): MealType[] {
  const ids = new Set(existing.map((m) => m.id));
  return [...existing, ...imported.filter((m) => !ids.has(m.id))];
}

/** Human-readable diary, grouped by day, oldest first. */
export function buildTextExport(entries: Entry[], mealTypes: MealType[], i18n: I18n): string {
  const mealById = new Map(mealTypes.map((m) => [m.id, i18n.mealTypeName(m)]));
  const sorted = [...entries].sort((a, b) => a.eatenAt - b.eatenAt);
  const lines: string[] = [i18n.t('appTitle'), ''];
  let currentDay: number | null = null;
  for (const entry of sorted) {
    const day = startOfDay(entry.eatenAt);
    if (day !== currentDay) {
      if (currentDay !== null) lines.push('');
      lines.push(`== ${i18n.formatFullDate(day)} ==`);
      currentDay = day;
    }
    const meal = entry.mealTypeId ? mealById.get(entry.mealTypeId) : undefined;
    lines.push(`${i18n.formatTime(entry.eatenAt)}${meal ? ` · ${meal}` : ''} — ${entry.text}`);
    const details: string[] = [];
    if (entry.hungerBefore) details.push(i18n.t('exportHunger', { value: entry.hungerBefore }));
    if (entry.fullnessAfter) details.push(i18n.t('exportFullness', { value: entry.fullnessAfter }));
    if (entry.photo) details.push(i18n.t('exportPhoto'));
    if (details.length) lines.push(`    ${details.join(' · ')}`);
    if (entry.note) lines.push(`    ${i18n.t('exportNote', { note: entry.note })}`);
  }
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
