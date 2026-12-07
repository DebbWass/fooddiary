import { useEffect, useRef, useState } from 'preact/hooks';
import type { Language, MealType } from '../types';
import { useI18n } from '../i18n/i18n';
import { getAllEntries, getEntriesInRange, upsertEntries } from '../data/entries';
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
import { preparePrintDiary, type PreparedPrint } from './PrintDiary';

const LANGUAGES: { value: Language; labelKey: 'languageHebrew' | 'languageEnglish' }[] = [
  { value: 'he', labelKey: 'languageHebrew' },
  { value: 'en', labelKey: 'languageEnglish' },
];

const PDF_MODES: { value: PdfRangeMode; labelKey: StringKey }[] = [
  { value: 'all', labelKey: 'pdfRangeAll' },
  { value: 'range', labelKey: 'pdfRangeDates' },
];

/** The PDF document being prepared (or ready) for the current selection. */
interface PdfPreparation {
  promise: Promise<PreparedPrint>;
  ready: PreparedPrint | null;
}

/** Language, meal types, backup and PDF export (FR-003, FR-007, FR-008, FR-009). */
export function SettingsView(props: {
  language: Language;
  onLanguageChange: (language: Language) => void;
  mealTypes: MealType[];
  onMealTypesChange: (mealTypes: MealType[]) => void;
  onDataChanged: () => void;
  onMessage: (message: string) => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const [newMealName, setNewMealName] = useState('');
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
  const pdfPreparation = useRef<PdfPreparation | null>(null);

  const pdfRange = pdfMode === 'range' ? resolveDateRange(pdfFrom, pdfTo) : null;
  const pdfKey = !pdfRange ? 'all' : pdfRange.ok ? `${pdfRange.start}-${pdfRange.end}` : null;

  // The document is prepared ahead of time, because iPhone Safari opens the print
  // dialog only when window.print() runs directly in the tap (BUG-008).
  useEffect(() => {
    if (pdfKey === null) return;
    const range = pdfRange?.ok ? { start: pdfRange.start, end: pdfRange.end } : null;
    let cancelled = false;
    const promise = (async () => {
      const entries = range
        ? await getEntriesInRange(range.start, range.end)
        : await getAllEntries();
      return preparePrintDiary({
        entries,
        mealTypes: props.mealTypes,
        i18n,
        range,
        fileTitle: pdfFileTitle(range),
      });
    })();
    const preparation: PdfPreparation = { promise, ready: null };
    promise.then(
      (prepared) => {
        if (cancelled) prepared.dispose();
        else preparation.ready = prepared;
      },
      () => undefined,
    );
    pdfPreparation.current = preparation;
    return () => {
      cancelled = true;
      preparation.ready?.dispose();
      if (pdfPreparation.current === preparation) pdfPreparation.current = null;
    };
    // i18n changes exactly when the language does; pdfRange is derived from pdfKey.
  }, [pdfKey, props.mealTypes, i18n, pdfDataVersion]);

  const renameMealType = (id: string, name: string) => {
    const trimmed = name.trim();
    const current = props.mealTypes.find((m) => m.id === id);
    if (!current || !trimmed || trimmed === i18n.mealTypeName(current)) return;
    props.onMealTypesChange(
      props.mealTypes.map((m) => (m.id === id ? { ...m, name: trimmed } : m)),
    );
  };

  const addMealType = (e: Event) => {
    e.preventDefault();
    const name = newMealName.trim();
    if (!name) return;
    props.onMealTypesChange([...props.mealTypes, { id: crypto.randomUUID(), name }]);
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
      const backup = await createBackup(await getAllEntries(), props.mealTypes);
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      downloadBlob(blob, backupFileName('json'));
    });

  const exportText = () =>
    run(async () => {
      const text = buildTextExport(await getAllEntries(), props.mealTypes, i18n);
      downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), backupFileName('txt'));
    });

  const printPrepared = (prepared: PreparedPrint, all: boolean) => {
    if (prepared.entryCount === 0) setPdfError(t(all ? 'pdfNoEntriesAll' : 'pdfNoEntries'));
    else prepared.print();
  };

  const exportPdf = () => {
    setPdfError(null);
    if (pdfRange && !pdfRange.ok) {
      setPdfError(t(pdfRange.error === 'invalidRange' ? 'pdfInvalidRange' : 'pdfMissingDates'));
      return;
    }
    const preparation = pdfPreparation.current;
    if (!preparation) return;
    // Usual case: the document is ready, so print() runs synchronously inside the tap.
    if (preparation.ready) {
      printPrepared(preparation.ready, !pdfRange);
      return;
    }
    // Tapped before the document was ready (e.g. many photos): wait, then print.
    return run(async () => {
      const prepared = await preparation.promise;
      if (pdfPreparation.current === preparation) printPrepared(prepared, !pdfRange);
    });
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
      const count = await upsertEntries(parsed.entries);
      props.onMealTypesChange(mergeMealTypes(props.mealTypes, parsed.mealTypes));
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
          {props.mealTypes.map((m) => (
            <li key={m.id} class="meal-type-row">
              <input
                class="input"
                dir="auto"
                aria-label={t('mealTypeNameLabel')}
                maxLength={60}
                // Key by language so translated default names refresh on language change.
                key={`${m.id}-${i18n.language}-${m.name ?? ''}`}
                defaultValue={i18n.mealTypeName(m)}
                onBlur={(e) => renameMealType(m.id, (e.currentTarget as HTMLInputElement).value)}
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
            </li>
          ))}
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
          disabled={busy}
          aria-describedby="pdf-hint"
          onClick={exportPdf}
        >
          <Icon name="file" size={18} />
          {t('pdfExport')}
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
