import { useRef, useState } from 'preact/hooks';
import type { MealType } from '../types';
import { MAX_TEXT_LENGTH } from '../types';
import { useI18n } from '../i18n/i18n';
import { addEntry } from '../data/entries';
import { useNow } from '../hooks';
import { fromDateAndTime, toDateInputValue, toTimeInputValue, withTimeOfDay } from '../utils/dates';
import { suggestMealTypeId } from '../utils/meals';
import { EntryDetailsFields, type EntryDetails } from './EntryFields';
import { Icon } from './Icon';
import { MealTag } from './EntryList';
import { errorMessageKey } from '../errors';

/** Fixed quick-add box at the top of the day view (FR-001, FR-002). */
export function QuickAdd(props: {
  /** Local midnight of the day the entry is added to. */
  day: number;
  mealTypes: MealType[];
  onSaved: () => void;
  onMessage: (message: string) => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const now = useNow();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState('');
  const [time, setTime] = useState<string | null>(null); // null = "now"
  const [mealChoice, setMealChoice] = useState<{ id: string | undefined } | null>(null); // null = auto
  const [details, setDetails] = useState<EntryDetails>({});
  const [showDetails, setShowDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eatenAt =
    time === null
      ? withTimeOfDay(props.day, now)
      : fromDateAndTime(toDateInputValue(props.day), time);
  const mealTypeId = mealChoice ? mealChoice.id : suggestMealTypeId(eatenAt, props.mealTypes);

  const reset = () => {
    setText('');
    setTime(null);
    setMealChoice(null);
    setDetails({});
    setShowDetails(false);
    setError(null);
  };

  const save = async () => {
    if (saving) return;
    if (!text.trim()) {
      setError(t('errorEmptyText'));
      textRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      await addEntry({
        ...details,
        text,
        mealTypeId,
        eatenAt: time === null ? withTimeOfDay(props.day, Date.now()) : eatenAt,
      });
      reset();
      props.onSaved();
      props.onMessage(t('saved'));
      // Ask the browser not to evict the diary under storage pressure.
      void navigator.storage?.persist?.().catch(() => undefined);
      textRef.current?.focus();
    } catch (err) {
      setError(t(errorMessageKey(err)));
    } finally {
      setSaving(false);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      void save();
    }
  };

  return (
    <form
      class="quick-add card"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div class="quick-add-row">
        <label class="visually-hidden" for="quick-add-text">
          {t('quickAddLabel')}
        </label>
        <textarea
          id="quick-add-text"
          ref={textRef}
          class="input quick-add-text"
          dir={text ? 'auto' : undefined}
          rows={1}
          maxLength={MAX_TEXT_LENGTH}
          enterkeyhint="send"
          placeholder={t('quickAddPlaceholder')}
          value={text}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'quick-add-error' : undefined}
          onInput={(e) => {
            const el = e.currentTarget as HTMLTextAreaElement;
            setText(el.value);
            if (error) setError(null);
            el.style.height = 'auto';
            el.style.height = `${el.scrollHeight}px`;
          }}
          onKeyDown={onKeyDown}
        />
        <button
          type="submit"
          class="icon-button icon-button-primary"
          aria-label={t('quickAddSave')}
          title={t('quickAddSave')}
          disabled={saving}
        >
          <Icon name="send" class="flip-rtl" />
        </button>
      </div>
      {error && (
        <p id="quick-add-error" class="form-error" role="alert">
          {error}
        </p>
      )}

      <div class="quick-add-meta">
        <label class="time-chip">
          <span class="visually-hidden">{t('timeLabel')}</span>
          <input
            type="time"
            value={time ?? toTimeInputValue(now)}
            onInput={(e) => setTime((e.currentTarget as HTMLInputElement).value || null)}
          />
        </label>
        {!showDetails && mealTypeId && (
          <MealTag
            mealType={props.mealTypes.find((m) => m.id === mealTypeId)!}
            mealTypes={props.mealTypes}
          />
        )}
        <button
          type="button"
          class="button button-quiet details-toggle"
          aria-expanded={showDetails}
          aria-controls="quick-add-details"
          onClick={() => setShowDetails(!showDetails)}
        >
          <Icon name={showDetails ? 'minus' : 'plus'} size={18} />
          {showDetails ? t('detailsHide') : t('detailsShow')}
        </button>
      </div>

      {showDetails && (
        <div id="quick-add-details">
          <EntryDetailsFields
            idPrefix="quick-add"
            mealTypes={props.mealTypes}
            value={{ ...details, mealTypeId }}
            onChange={(next) => {
              if (next.mealTypeId !== mealTypeId) setMealChoice({ id: next.mealTypeId });
              const { mealTypeId: _ignored, ...rest } = next;
              setDetails(rest);
            }}
            onError={setError}
          />
        </div>
      )}
    </form>
  );
}
