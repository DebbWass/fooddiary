import { useState } from 'preact/hooks';
import type { WeightRecord } from '../types';
import { MAX_TEXT_LENGTH } from '../types';
import { useI18n } from '../i18n/i18n';
import { deleteWeight, saveWeight } from '../data/weights';
import { numberInputValue, parseOptionalNumber } from '../utils/numbers';
import { errorMessageKey } from '../errors';
import { ValidationError } from '../data/entries';
import { ConfirmDialog, Dialog } from './Dialog';
import { Icon } from './Icon';

/** Record, edit or delete the weight of one day (FR-011). Neutral: no goals or comparisons. */
export function WeightEditor(props: {
  record?: WeightRecord;
  /** "YYYY-MM-DD" for a new record. */
  date: string;
  onClose: () => void;
  onChanged: (message: string) => void;
}) {
  const { t } = useI18n();
  const existing = props.record;
  const [date, setDate] = useState(existing?.date ?? props.date);
  const [kg, setKg] = useState(numberInputValue(existing?.kg));
  const [note, setNote] = useState(existing?.note ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async (e: Event) => {
    e.preventDefault();
    setSaving(true);
    try {
      const value = parseOptionalNumber(kg);
      if (value === undefined) throw new ValidationError('invalidWeight');
      await saveWeight({ date, kg: value, note }, existing?.date);
      props.onChanged(t('saved'));
      props.onClose();
    } catch (err) {
      setError(t(errorMessageKey(err)));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    try {
      await deleteWeight(existing.date);
      props.onChanged(t('deleted'));
      props.onClose();
    } catch {
      setConfirmDelete(false);
      setError(t('errorGeneric'));
    }
  };

  return (
    <>
      <Dialog labelledBy="weight-title" onClose={props.onClose}>
        <form class="editor" onSubmit={save} noValidate>
          <div class="dialog-header">
            <h2 id="weight-title" class="dialog-title">
              {t(existing ? 'weightEditTitle' : 'weightNewTitle')}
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

          <div class="field-row">
            <div class="field">
              <label class="field-label" for="weight-kg">
                {t('weightLabel')}
              </label>
              <input
                id="weight-kg"
                class="input"
                type="text"
                inputMode="decimal"
                dir="ltr"
                autoComplete="off"
                required
                value={kg}
                onInput={(e) => setKg((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
            <div class="field">
              <label class="field-label" for="weight-date">
                {t('dateLabel')}
              </label>
              <input
                id="weight-date"
                class="input"
                type="date"
                required
                value={date}
                onInput={(e) => setDate((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
          </div>
          <p class="muted small">{t('weightOnePerDay')}</p>

          <div class="field">
            <label class="field-label" for="weight-note">
              {t('noteLabel')}
            </label>
            <input
              id="weight-note"
              class="input"
              dir="auto"
              maxLength={MAX_TEXT_LENGTH}
              placeholder={t('optional')}
              value={note}
              onInput={(e) => setNote((e.currentTarget as HTMLInputElement).value)}
            />
          </div>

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
            {existing && (
              <button
                type="button"
                class="button button-quiet button-danger-text push-end"
                onClick={() => setConfirmDelete(true)}
              >
                <Icon name="trash" size={18} />
                {t('delete')}
              </button>
            )}
          </div>
        </form>
      </Dialog>
      {confirmDelete && (
        <ConfirmDialog
          title={t('weightConfirmDeleteTitle')}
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
