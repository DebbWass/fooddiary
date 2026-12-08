import { useState } from 'preact/hooks';
import type { Activity } from '../types';
import { MAX_TEXT_LENGTH } from '../types';
import { useI18n } from '../i18n/i18n';
import { addActivity, deleteActivity, updateActivity } from '../data/activities';
import { fromDateAndTime, toDateInputValue, toTimeInputValue, withTimeOfDay } from '../utils/dates';
import { numberInputValue, parseOptionalNumber } from '../utils/numbers';
import { errorMessageKey } from '../errors';
import { ConfirmDialog, Dialog } from './Dialog';
import { Icon } from './Icon';

/** Add a new activity on `day`, or edit / delete an existing one (FR-010). */
export function ActivityEditor(props: {
  activity?: Activity;
  /** Local midnight of the day a new activity is added to. */
  day: number;
  onClose: () => void;
  onChanged: (message: string) => void;
}) {
  const { t } = useI18n();
  const existing = props.activity;
  const initialTime = existing?.doneAt ?? withTimeOfDay(props.day, Date.now());
  const [text, setText] = useState(existing?.text ?? '');
  const [date, setDate] = useState(toDateInputValue(initialTime));
  const [time, setTime] = useState(toTimeInputValue(initialTime));
  const [duration, setDuration] = useState(numberInputValue(existing?.durationMin));
  const [distance, setDistance] = useState(numberInputValue(existing?.distanceKm));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async (e: Event) => {
    e.preventDefault();
    setSaving(true);
    try {
      const draft = {
        text,
        doneAt: fromDateAndTime(date, time),
        durationMin: parseOptionalNumber(duration),
        distanceKm: parseOptionalNumber(distance),
      };
      if (existing) await updateActivity(existing.id, draft);
      else await addActivity(draft);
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
      await deleteActivity(existing.id);
      props.onChanged(t('deleted'));
      props.onClose();
    } catch {
      setConfirmDelete(false);
      setError(t('errorGeneric'));
    }
  };

  return (
    <>
      <Dialog labelledBy="activity-title" onClose={props.onClose}>
        <form class="editor" onSubmit={save} noValidate>
          <div class="dialog-header">
            <h2 id="activity-title" class="dialog-title">
              {t(existing ? 'activityEditTitle' : 'activityNewTitle')}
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
            <label class="field-label" for="activity-text">
              {t('activityTextLabel')}
            </label>
            <textarea
              id="activity-text"
              class="input"
              dir="auto"
              rows={2}
              maxLength={MAX_TEXT_LENGTH}
              required
              placeholder={t('activityTextPlaceholder')}
              value={text}
              onInput={(e) => setText((e.currentTarget as HTMLTextAreaElement).value)}
            />
          </div>

          <div class="field-row">
            <div class="field">
              <label class="field-label" for="activity-date">
                {t('dateLabel')}
              </label>
              <input
                id="activity-date"
                class="input"
                type="date"
                required
                value={date}
                onInput={(e) => setDate((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
            <div class="field">
              <label class="field-label" for="activity-time">
                {t('timeLabel')}
              </label>
              <input
                id="activity-time"
                class="input"
                type="time"
                required
                value={time}
                onInput={(e) => setTime((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
          </div>

          <div class="field-row">
            <div class="field">
              <label class="field-label" for="activity-duration">
                {t('durationLabel')}
              </label>
              <input
                id="activity-duration"
                class="input"
                type="text"
                inputMode="numeric"
                dir="ltr"
                autoComplete="off"
                placeholder={t('optional')}
                value={duration}
                onInput={(e) => setDuration((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
            <div class="field">
              <label class="field-label" for="activity-distance">
                {t('distanceLabel')}
              </label>
              <input
                id="activity-distance"
                class="input"
                type="text"
                inputMode="decimal"
                dir="ltr"
                autoComplete="off"
                placeholder={t('optional')}
                value={distance}
                onInput={(e) => setDistance((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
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
          title={t('activityConfirmDeleteTitle')}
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
