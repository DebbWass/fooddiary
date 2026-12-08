import type { Entry, MealType, ScaleValue } from '../types';
import { SCALE_VALUES } from '../types';
import { useI18n } from '../i18n/i18n';
import type { StringKey } from '../i18n/strings';
import { usePhotoUrl } from '../hooks';
import { resolveMealColors } from '../utils/mealColors';

/** A meal type name in the meal type's colour (CR-005). */
export function MealTag(props: { mealType: MealType; mealTypes: MealType[] }) {
  const { mealTypeName } = useI18n();
  return (
    <span
      class="meal-tag"
      data-meal-color={resolveMealColors(props.mealTypes).get(props.mealType.id)}
    >
      {mealTypeName(props.mealType)}
    </span>
  );
}

function ScaleDisplay(props: { labelKey: StringKey; value: ScaleValue }) {
  const { t } = useI18n();
  const label = `${t(props.labelKey)} ${t('scaleValue', { value: props.value })}`;
  return (
    <span class="scale-display" role="img" aria-label={label}>
      <span aria-hidden="true">{t(props.labelKey)}</span>
      <span class="scale-display-dots" aria-hidden="true">
        {SCALE_VALUES.map((v) => (
          <span key={v} class="dot" data-filled={v <= props.value} />
        ))}
      </span>
    </span>
  );
}

export function EntryCard(props: {
  entry: Entry;
  mealTypes: MealType[];
  onEdit: (entry: Entry) => void;
}) {
  const i18n = useI18n();
  const { entry } = props;
  const photoUrl = usePhotoUrl(entry.photo);
  const mealType = entry.mealTypeId
    ? props.mealTypes.find((m) => m.id === entry.mealTypeId)
    : undefined;
  const mealColor = mealType ? resolveMealColors(props.mealTypes).get(mealType.id) : undefined;

  return (
    <li>
      <button
        type="button"
        class="entry-card card"
        data-meal-color={mealColor}
        onClick={() => props.onEdit(entry)}
      >
        <span class="entry-head">
          <time class="entry-time" dateTime={new Date(entry.eatenAt).toISOString()}>
            {i18n.formatTime(entry.eatenAt)}
          </time>
          {mealType && <MealTag mealType={mealType} mealTypes={props.mealTypes} />}
        </span>
        <span class="entry-body">
          <span class="entry-text" dir="auto">
            {entry.text}
          </span>
          {photoUrl && <img class="entry-photo" src={photoUrl} alt={i18n.t('photoAlt')} />}
        </span>
        {(entry.hungerBefore || entry.fullnessAfter) && (
          <span class="entry-scales">
            {entry.hungerBefore && (
              <ScaleDisplay labelKey="hungerBefore" value={entry.hungerBefore} />
            )}
            {entry.fullnessAfter && (
              <ScaleDisplay labelKey="fullnessAfter" value={entry.fullnessAfter} />
            )}
          </span>
        )}
        {entry.note && (
          <span class="entry-note" dir="auto">
            {entry.note}
          </span>
        )}
      </button>
    </li>
  );
}

/** Entries sorted by time ascending. */
export function EntryList(props: {
  entries: Entry[];
  mealTypes: MealType[];
  onEdit: (entry: Entry) => void;
  emptyText?: string;
}) {
  if (props.entries.length === 0) {
    return props.emptyText ? <p class="empty">{props.emptyText}</p> : null;
  }
  const sorted = [...props.entries].sort(
    (a, b) => a.eatenAt - b.eatenAt || a.createdAt - b.createdAt,
  );
  return (
    <ul class="entry-list">
      {sorted.map((entry) => (
        <EntryCard key={entry.id} entry={entry} mealTypes={props.mealTypes} onEdit={props.onEdit} />
      ))}
    </ul>
  );
}
