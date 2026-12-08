import { useEffect, useRef, useState } from 'preact/hooks';
import type { Features, Language, MealColor, MealType } from '../types';
import { MEAL_COLORS } from '../types';
import { useI18n } from '../i18n/i18n';
import { getAllEntries, getEntriesInRange, upsertEntries } from '../data/entries';
import { getActivitiesInRange, getAllActivities, upsertActivities } from '../data/activities';
import { getAllWeights, getWeightsInRange, upsertWeights } from '../data/weights';
import {
  backupFileName,
  buildTextExport,
  createBackup,
  downloadBlob,
  mergeMealTypes,
  parseBackup,
} from '../utils/backup';
import { addDays, startOfDay, toDateInputValue } from '../utils/dates';
import { pdfFileTitle, resolveDateRange, type PdfRangeMode } from '../utils/pdfExport';
import type { StringKey } from '../i18n/strings';
import { Icon } from './Icon';
import { createDiaryPdf, deliverPdf } from '../utils/pdfDiary';
import { MEAL_COLOR_LABELS, nextFreeMealColor, resolveMealColors } from '../utils/mealColors';

const LANGUAGES: { value: Language; labelKey: 'languageHebrew' | 'languageEnglish' }[] = [
  { value: 'he', labelKey: 'languageHebrew' },
  { value: 'en', labelKey: 'languageEnglish' },
];

const FEATURES: { key: keyof Features; labelKey: StringKey }[] = [
  { key: 'activity', labelKey: 'featureActivity' },
  { key: 'weight', labelKey: 'featureWeight' },
];

const PDF_MODES: { value: PdfRangeMode; labelKey: StringKey }[] = [
  { value: 'all', labelKey: 'pdfRangeAll' },
  { value: 'range', labelKey: 'pdfRangeDates' },
];

/** The PDF file for the current selection: being created, ready, or failed. */
type PdfState =
  | { status: 'preparing' }
  | { status: 'ready'; itemCount: number; file: File | null }
  | { status: 'failed' };

/**
 * Language, meal types, optional trackers, backup and PDF export
 * (FR-003, FR-007, FR-008, FR-009, FR-010, FR-011).
 */
export function SettingsView(props: {
  language: Language;
  onLanguageChange: (language: Language) => void;
  mealTypes: MealType[];
  onMealTypesChange: (mealTypes: MealType[]) => void;
  features: Features;
  onFeaturesChange: (features: Features) => void;
  onDataChanged: () => void;
  onMessage: (message: string) => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const [newMealName, setNewMealName] = useState('');
  /** The meal type whose colour palette is open. */
  const [colorPickerId, setColorPickerId] = useState<string | null>(null);
  const mealColors = resolveMealColors(props.mealTypes);
  const [busy, setBusy] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pdfMode, setPdfMode] = useState<PdfRangeMode>('all');
  const [pdfFrom, setPdfFrom] = useState(() =>
    toDateInputValue(addDays(startOfDay(Date.now()), -6)),
  );
  const [pdfTo, setPdfTo] = useState(() => toDateInputValue(Date.now()));
  const [pdfError, setPdfError] = useState<string | null>(null);
  /** Bumped after a restore, so the prepared PDF document includes the restored entries. */
  const [pdfDataVersion, setPdfDataVersion] = useState(0);
  const [pdf, setPdf] = useState<PdfState | null>(null);

  const pdfRange = pdfMode === 'range' ? resolveDateRange(pdfFrom, pdfTo) : null;
  const withActivities = props.features.activity;
  const withWeights = props.features.weight;
  const pdfKey = !pdfRange ? 'all' : pdfRange.ok ? `${pdfRange.start}-${pdfRange.end}` : null;

  // The file is created ahead of time: iPhone opens the share sheet only when it is
  // requested directly in the tap, with nothing awaited before it (BUG-008, BUG-011).
  useEffect(() => {
    if (pdfKey === null) {
      setPdf(null);
      return;
    }
    const range = pdfRange?.ok ? { start: pdfRange.start, end: pdfRange.end } : null;
    let cancelled = false;
    setPdf({ status: 'preparing' });
    (async () => {
      const entries = range
        ? await getEntriesInRange(range.start, range.end)
        : await getAllEntries();
      const activities = !withActivities
        ? []
        : range
          ? await getActivitiesInRange(range.start, range.end)
          : await getAllActivities();
      const weights = !withWeights
        ? []
        : range
          ? await getWeightsInRange(
              toDateInputValue(range.start),
              toDateInputValue(addDays(range.end, -1)),
            )
          : await getAllWeights();
      const itemCount = entries.length + activities.length + weights.length;
      if (cancelled) return;
      if (itemCount === 0) {
        setPdf({ status: 'ready', itemCount, file: null });
        return;
      }
      const file = await createDiaryPdf({
        entries,
        activities,
        weights,
        mealTypes: props.mealTypes,
        i18n,
        range,
        now: Date.now(),
        fileTitle: pdfFileTitle(range),
        isCancelled: () => cancelled,
      });
      if (!cancelled) setPdf({ status: 'ready', itemCount, file });
    })().catch(() => {
      if (!cancelled) setPdf({ status: 'failed' });
    });
    return () => {
      cancelled = true;
    };
    // i18n changes exactly when the language does; pdfRange is derived from pdfKey.
  }, [pdfKey, props.mealTypes, i18n, pdfDataVersion, withActivities, withWeights]);

  const renameMealType = (id: string, name: string) => {
    const trimmed = name.trim();
    const current = props.mealTypes.find((m) => m.id === id);
    if (!current || !trimmed || trimmed === i18n.mealTypeName(current)) return;
    props.onMealTypesChange(
      props.mealTypes.map((m) => (m.id === id ? { ...m, name: trimmed } : m)),
    );
  };

  const setMealColor = (id: string, color: MealColor) => {
    props.onMealTypesChange(props.mealTypes.map((m) => (m.id === id ? { ...m, color } : m)));
  };

  const addMealType = (e: Event) => {
    e.preventDefault();
    const name = newMealName.trim();
    if (!name) return;
    props.onMealTypesChange([
      ...props.mealTypes,
      { id: crypto.randomUUID(), name, color: nextFreeMealColor(props.mealTypes) },
    ]);
    setNewMealName('');
  };

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
    } catch {
      props.onMessage(t('errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  const downloadBackup = () =>
    run(async () => {
      // The backup always holds everything, also data of trackers that are switched off.
      const backup = await createBackup(await getAllEntries(), props.mealTypes, {
        activities: await getAllActivities(),
        weights: await getAllWeights(),
        features: props.features,
      });
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      downloadBlob(blob, backupFileName('json'));
    });

  const exportText = () =>
    run(async () => {
      const text = buildTextExport(await getAllEntries(), props.mealTypes, i18n, {
        activities: props.features.activity ? await getAllActivities() : [],
        weights: props.features.weight ? await getAllWeights() : [],
      });
      downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), backupFileName('txt'));
    });

  const exportPdf = () => {
    setPdfError(null);
    if (pdfRange && !pdfRange.ok) {
      setPdfError(t(pdfRange.error === 'invalidRange' ? 'pdfInvalidRange' : 'pdfMissingDates'));
      return;
    }
    if (pdf?.status === 'failed') {
      setPdfError(t('errorGeneric'));
      return;
    }
    if (pdf?.status !== 'ready') return;
    if (!pdf.file) {
      setPdfError(t(pdfRange ? 'pdfNoEntries' : 'pdfNoEntriesAll'));
      return;
    }
    // Synchronous up to navigator.share(), so iPhone treats it as part of the tap.
    deliverPdf(pdf.file).catch(() => setPdfError(t('errorGeneric')));
  };

  const restore = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setRestoreStatus(null);
    setBusy(true);
    try {
      let parsed;
      try {
        parsed = parseBackup(await file.text());
      } catch {
        setRestoreStatus({ ok: false, text: t('restoreError') });
        return;
      }
      const count =
        (await upsertEntries(parsed.entries)) +
        (await upsertActivities(parsed.activities)) +
        (await upsertWeights(parsed.weights));
      props.onMealTypesChange(mergeMealTypes(props.mealTypes, parsed.mealTypes));
      // Show restored trackers; never switch one off.
      if (
        (parsed.features.activity && !props.features.activity) ||
        (parsed.features.weight && !props.features.weight)
      )
        props.onFeaturesChange({
          activity: props.features.activity || parsed.features.activity === true,
          weight: props.features.weight || parsed.features.weight === true,
        });
      props.onDataChanged();
      setPdfDataVersion((v) => v + 1);
      setRestoreStatus({ ok: true, text: t('restoreDone', { count }) });
    } catch {
      setRestoreStatus({ ok: false, text: t('errorGeneric') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="settings">
      <h2 class="visually-hidden">{t('settingsTitle')}</h2>

      <section class="card settings-section" aria-labelledby="language-title">
        <h3 id="language-title" class="section-title">
          {t('languageLabel')}
        </h3>
        <div class="segmented" role="group" aria-labelledby="language-title">
          {LANGUAGES.map((l) => (
            <button
              type="button"
              key={l.value}
              lang={l.value}
              dir={l.value === 'he' ? 'rtl' : 'ltr'}
              class="segment"
              aria-pressed={props.language === l.value}
              onClick={() => props.onLanguageChange(l.value)}
            >
              {t(l.labelKey)}
            </button>
          ))}
        </div>
      </section>

      <section class="card settings-section" aria-labelledby="meal-types-title">
        <h3 id="meal-types-title" class="section-title">
          {t('mealTypesTitle')}
        </h3>
        <p class="muted">{t('mealTypesHint')}</p>
        <ul class="meal-type-list">
          {props.mealTypes.map((m) => {
            const name = i18n.mealTypeName(m);
            const color = mealColors.get(m.id)!;
            const open = colorPickerId === m.id;
            return (
              <li key={m.id}>
                <div class="meal-type-row">
                  <button
                    type="button"
                    id={`meal-color-${m.id}`}
                    class="swatch-button"
                    data-meal-color={color}
                    aria-expanded={open}
                    aria-controls={`meal-colors-${m.id}`}
                    aria-label={t('mealTypeColor', { name, color: t(MEAL_COLOR_LABELS[color]) })}
                    title={t('mealTypeColor', { name, color: t(MEAL_COLOR_LABELS[color]) })}
                    onClick={() => setColorPickerId(open ? null : m.id)}
                  >
                    <span class="swatch" aria-hidden="true" />
                  </button>
                  <input
                    class="input"
                    dir="auto"
                    aria-label={t('mealTypeNameLabel')}
                    maxLength={60}
                    // Key by language so translated default names refresh on language change.
                    key={`${m.id}-${i18n.language}-${m.name ?? ''}`}
                    defaultValue={i18n.mealTypeName(m)}
                    onBlur={(e) =>
                      renameMealType(m.id, (e.currentTarget as HTMLInputElement).value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
                    }}
                  />
                  <button
                    type="button"
                    class="icon-button"
                    aria-label={t('mealTypeDelete', { name: i18n.mealTypeName(m) })}
                    title={t('mealTypeDelete', { name: i18n.mealTypeName(m) })}
                    onClick={() =>
                      props.onMealTypesChange(props.mealTypes.filter((x) => x.id !== m.id))
                    }
                  >
                    <Icon name="trash" size={20} />
                  </button>
                </div>
                {open && (
                  <div
                    id={`meal-colors-${m.id}`}
                    class="swatch-palette"
                    role="group"
                    aria-label={t('mealColorChoose', { name })}
                  >
                    {MEAL_COLORS.map((c) => (
                      <button
                        type="button"
                        key={c}
                        class="swatch-button"
                        data-meal-color={c}
                        aria-pressed={c === color}
                        aria-label={t(MEAL_COLOR_LABELS[c])}
                        title={t(MEAL_COLOR_LABELS[c])}
                        onClick={() => {
                          setMealColor(m.id, c);
                          setColorPickerId(null);
                          document.getElementById(`meal-color-${m.id}`)?.focus();
                        }}
                      >
                        <span class="swatch" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <form class="meal-type-row" onSubmit={addMealType}>
          <input
            class="input"
            dir="auto"
            maxLength={60}
            aria-label={t('mealTypeNewPlaceholder')}
            placeholder={t('mealTypeNewPlaceholder')}
            value={newMealName}
            onInput={(e) => setNewMealName((e.currentTarget as HTMLInputElement).value)}
          />
          <button type="submit" class="button button-secondary" disabled={!newMealName.trim()}>
            <Icon name="plus" size={18} />
            {t('mealTypeAdd')}
          </button>
        </form>
      </section>

      <section class="card settings-section" aria-labelledby="features-title">
        <h3 id="features-title" class="section-title">
          {t('featuresTitle')}
        </h3>
        <p class="muted">{t('featuresHint')}</p>
        {FEATURES.map((f) => (
          <label key={f.key} class="switch-row">
            <span>{t(f.labelKey)}</span>
            <input
              type="checkbox"
              role="switch"
              class="switch"
              checked={props.features[f.key]}
              onChange={(e) =>
                props.onFeaturesChange({
                  ...props.features,
                  [f.key]: (e.currentTarget as HTMLInputElement).checked,
                })
              }
            />
          </label>
        ))}
      </section>

      <section class="card settings-section" aria-labelledby="data-title">
        <h3 id="data-title" class="section-title">
          {t('dataTitle')}
        </h3>
        <p class="muted">{t('dataHint')}</p>
        <div class="button-stack">
          <button
            type="button"
            class="button button-primary"
            disabled={busy}
            onClick={downloadBackup}
          >
            <Icon name="download" size={18} />
            {t('backupDownload')}
          </button>
          <button
            type="button"
            class="button button-secondary"
            disabled={busy}
            aria-describedby="restore-hint"
            onClick={() => fileRef.current?.click()}
          >
            <Icon name="upload" size={18} />
            {t('backupRestore')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            class="visually-hidden"
            tabIndex={-1}
            aria-hidden="true"
            onChange={restore}
          />
          <p id="restore-hint" class="muted small">
            {t('restoreHint')}
          </p>
          <button
            type="button"
            class="button button-secondary"
            disabled={busy}
            onClick={exportText}
          >
            <Icon name="text" size={18} />
            {t('exportText')}
          </button>
        </div>
        <p
          class={restoreStatus?.ok === false ? 'form-error' : 'status'}
          role="status"
          aria-live="polite"
        >
          {restoreStatus?.text}
        </p>
      </section>

      <section class="card settings-section" aria-labelledby="pdf-title">
        <h3 id="pdf-title" class="section-title">
          {t('pdfTitle')}
        </h3>
        <div class="segmented" role="group" aria-label={t('pdfRangeLabel')}>
          {PDF_MODES.map((m) => (
            <button
              type="button"
              key={m.value}
              class="segment"
              aria-pressed={pdfMode === m.value}
              onClick={() => {
                setPdfMode(m.value);
                setPdfError(null);
              }}
            >
              {t(m.labelKey)}
            </button>
          ))}
        </div>
        {pdfMode === 'range' && (
          <div class="field-row">
            <label class="field">
              <span class="field-label">{t('pdfFrom')}</span>
              <input
                type="date"
                class="input"
                value={pdfFrom}
                max={pdfTo || undefined}
                onInput={(e) => {
                  setPdfFrom((e.currentTarget as HTMLInputElement).value);
                  setPdfError(null);
                }}
              />
            </label>
            <label class="field">
              <span class="field-label">{t('pdfTo')}</span>
              <input
                type="date"
                class="input"
                value={pdfTo}
                min={pdfFrom || undefined}
                onInput={(e) => {
                  setPdfTo((e.currentTarget as HTMLInputElement).value);
                  setPdfError(null);
                }}
              />
            </label>
          </div>
        )}
        <p id="pdf-hint" class="muted small">
          {t('pdfHint')}
        </p>
        <button
          type="button"
          class="button button-primary"
          disabled={busy || pdf?.status === 'preparing'}
          aria-describedby="pdf-hint"
          onClick={exportPdf}
        >
          <Icon name="file" size={18} />
          {pdf?.status === 'preparing' ? t('pdfPreparing') : t('pdfExport')}
        </button>
        <p class="form-error" role="status" aria-live="polite">
          {pdfError}
        </p>
      </section>

      <section class="card settings-section" aria-labelledby="about-title">
        <h3 id="about-title" class="section-title">
          {t('aboutTitle')}
        </h3>
        <p class="muted">{t('aboutText')}</p>
        <p class="muted small">v{__APP_VERSION__}</p>
      </section>
    </div>
  );
}
