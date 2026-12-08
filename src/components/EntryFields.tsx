import { useRef, useState } from 'preact/hooks';
import type { MealType, ScaleValue } from '../types';
import { SCALE_VALUES } from '../types';
import { useI18n } from '../i18n/i18n';
import type { StringKey } from '../i18n/strings';
import { resizeImage } from '../utils/image';
import { usePhotoUrl } from '../hooks';
import { resolveMealColors } from '../utils/mealColors';
import { Icon } from './Icon';

/** Optional details of an entry, shared by quick add and the editor (FR-002). */
export interface EntryDetails {
  mealTypeId?: string;
  hungerBefore?: ScaleValue;
  fullnessAfter?: ScaleValue;
  note?: string;
  photo?: Blob;
}

export function MealTypePicker(props: {
  mealTypes: MealType[];
  value: string | undefined;
  onChange: (id: string | undefined) => void;
}) {
  const { t, mealTypeName } = useI18n();
  if (props.mealTypes.length === 0) return null;
  const colors = resolveMealColors(props.mealTypes);
  return (
    <div class="field">
      <span class="field-label" aria-hidden="true">
        {t('mealTypeLabel')}
      </span>
      <div class="chips" role="group" aria-label={t('mealTypeLabel')}>
        {props.mealTypes.map((m) => (
          <button
            type="button"
            key={m.id}
            class="chip"
            data-meal-color={colors.get(m.id)}
            aria-pressed={props.value === m.id}
            onClick={() => props.onChange(props.value === m.id ? undefined : m.id)}
          >
            {mealTypeName(m)}
          </button>
        ))}
        <button
          type="button"
          class="chip chip-quiet"
          aria-pressed={!props.value}
          onClick={() => props.onChange(undefined)}
        >
          {t('mealTypeNone')}
        </button>
      </div>
    </div>
  );
}

export function ScalePicker(props: {
  labelKey: StringKey;
  value: ScaleValue | undefined;
  onChange: (value: ScaleValue | undefined) => void;
}) {
  const { t } = useI18n();
  const label = t(props.labelKey);
  return (
    <div class="field">
      <span class="field-label" aria-hidden="true">
        {label}
      </span>
      <div class="scale" role="group" aria-label={label}>
        <span class="scale-end" aria-hidden="true">
          {t('scaleLow')}
        </span>
        {SCALE_VALUES.map((v) => (
          <button
            type="button"
            key={v}
            class="scale-dot"
            aria-pressed={props.value === v}
            aria-label={t('scaleValue', { value: v })}
            data-filled={props.value !== undefined && v <= props.value}
            onClick={() => props.onChange(props.value === v ? undefined : v)}
          />
        ))}
        <span class="scale-end" aria-hidden="true">
          {t('scaleHigh')}
        </span>
      </div>
    </div>
  );
}

export function PhotoPicker(props: {
  value: Blob | undefined;
  onChange: (photo: Blob | undefined) => void;
  onError: (message: string) => void;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const url = usePhotoUrl(props.value);

  const onFile = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setBusy(true);
    try {
      props.onChange(await resizeImage(file));
    } catch {
      props.onError(t('errorPhoto'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="field">
      <span class="field-label">{t('photoLabel')}</span>
      <div class="photo-picker">
        {url && <img class="photo-thumb" src={url} alt={t('photoAlt')} />}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          class="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={onFile}
        />
        <button
          type="button"
          class="button button-secondary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <Icon name="camera" size={18} />
          {props.value ? t('photoReplace') : t('photoAdd')}
        </button>
        {props.value && (
          <button
            type="button"
            class="button button-quiet"
            onClick={() => props.onChange(undefined)}
          >
            <Icon name="close" size={18} />
            {t('photoRemove')}
          </button>
        )}
      </div>
    </div>
  );
}

/** All optional detail fields together. */
export function EntryDetailsFields(props: {
  idPrefix: string;
  mealTypes: MealType[];
  value: EntryDetails;
  onChange: (value: EntryDetails) => void;
  onError: (message: string) => void;
}) {
  const { t } = useI18n();
  const set = (patch: Partial<EntryDetails>) => props.onChange({ ...props.value, ...patch });
  const noteId = `${props.idPrefix}-note`;
  return (
    <div class="details">
      <MealTypePicker
        mealTypes={props.mealTypes}
        value={props.value.mealTypeId}
        onChange={(mealTypeId) => set({ mealTypeId })}
      />
      <ScalePicker
        labelKey="hungerBefore"
        value={props.value.hungerBefore}
        onChange={(hungerBefore) => set({ hungerBefore })}
      />
      <ScalePicker
        labelKey="fullnessAfter"
        value={props.value.fullnessAfter}
        onChange={(fullnessAfter) => set({ fullnessAfter })}
      />
      <div class="field">
        <label class="field-label" for={noteId}>
          {t('noteLabel')}
        </label>
        <textarea
          id={noteId}
          class="input"
          dir={props.value.note ? 'auto' : undefined}
          rows={2}
          maxLength={2000}
          placeholder={t('notePlaceholder')}
          value={props.value.note ?? ''}
          onInput={(e) => set({ note: (e.currentTarget as HTMLTextAreaElement).value })}
        />
      </div>
      <PhotoPicker
        value={props.value.photo}
        onChange={(photo) => set({ photo })}
        onError={props.onError}
      />
    </div>
  );
}
