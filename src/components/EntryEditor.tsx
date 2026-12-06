import { useState } from 'preact/hooks';
import type { Entry, MealType } from '../types';
import { MAX_TEXT_LENGTH } from '../types';
import { useI18n } from '../i18n/i18n';
import { deleteEntry, updateEntry } from '../data/entries';
import { fromDateAndTime, toDateInputValue, toTimeInputValue } from '../utils/dates';
import { errorMessageKey } from '../errors';
import { ConfirmDialog, Dialog } from './Dialog';
import { EntryDetailsFields, type EntryDetails } from './EntryFields';
import { Icon } from './Icon';

/** Edit or delete an existing entry (FR-005). */
export function EntryEditor(props: {
  entry: Entry;
  mealTypes: MealType[];
  onClose: () => void;
  onChanged: (message: string) => void;
}) {
  const { t } = useI18n();
  const { entry } = props;
  const [text, setText] = useState(entry.text);
  const [date, setDate] = useState(toDateInputValue(entry.eatenAt));
  const [time, setTime] = useState(toTimeInputValue(entry.eatenAt));
  const [details, setDetails] = useState<EntryDetails>({
    mealTypeId: entry.mealTypeId,
    hungerBefore: entry.hungerBefore,
    fullnessAfter: entry.fullnessAfter,
    note: entry.note,
    photo: entry.photo,
  });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async (e: Event) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateEntry(entry.id, { ...details, text, eatenAt: fromDateAndTime(date, time) });
      props.onChanged(t('saved'));
      props.onClose();
    } catch (err) {
      setError(t(errorMessageKey(err)));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await deleteEntry(entry.id);
      props.onChanged(t('deleted'));
      props.onClose();
    } catch {
      setConfirmDelete(false);
      setError(t('errorGeneric'));
    }
  };

  return (
    <>
      <Dialog labelledBy="editor-title" onClose={props.onClose}>
        <form class="editor" onSubmit={save}>
          <div class="dialog-header">
            <h2 id="editor-title" class="dialog-title">
              {t('editorTitle')}
            </h2>
            <button
              type="button"
              class="icon-button"
              aria-label={t('close')}
              title={t('close')}
              onClick={props.onClose}
            >
              <Icon name="close" />
            </button>
          </div>

          <div class="field">
            <label class="field-label" for="editor-text">
              {t('entryTextLabel')}
            </label>
            <textarea
              id="editor-text"
              class="input"
              dir="auto"
              rows={3}
              maxLength={MAX_TEXT_LENGTH}
              required
              value={text}
              onInput={(e) => setText((e.currentTarget as HTMLTextAreaElement).value)}
            />
          </div>

          <div class="field-row">
            <div class="field">
              <label class="field-label" for="editor-date">
                {t('dateLabel')}
              </label>
              <input
                id="editor-date"
                class="input"
                type="date"
                required
                value={date}
                onInput={(e) => setDate((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
            <div class="field">
              <label class="field-label" for="editor-time">
                {t('timeLabel')}
              </label>
              <input
                id="editor-time"
                class="input"
                type="time"
                required
                value={time}
                onInput={(e) => setTime((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
          </div>

          <EntryDetailsFields
            idPrefix="editor"
            mealTypes={props.mealTypes}
            value={details}
            onChange={setDetails}
            onError={setError}
          />

          {error && (
            <p class="form-error" role="alert">
              {error}
            </p>
          )}

          <div class="dialog-actions">
            <button type="submit" class="button button-primary" disabled={saving}>
              {t('save')}
            </button>
            <button type="button" class="button button-secondary" onClick={props.onClose}>
              {t('cancel')}
            </button>
            <button
              type="button"
              class="button button-quiet button-danger-text push-end"
              onClick={() => setConfirmDelete(true)}
            >
              <Icon name="trash" size={18} />
              {t('delete')}
            </button>
          </div>
        </form>
      </Dialog>
      {confirmDelete && (
        <ConfirmDialog
          title={t('confirmDeleteTitle')}
          body={t('confirmDeleteBody')}
          confirmLabel={t('delete')}
          cancelLabel={t('cancel')}
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}
