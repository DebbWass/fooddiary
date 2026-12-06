import { useRef, useState } from 'preact/hooks';
import type { Language, MealType } from '../types';
import { useI18n } from '../i18n/i18n';
import { getAllEntries, upsertEntries } from '../data/entries';
import {
  backupFileName,
  buildTextExport,
  createBackup,
  downloadBlob,
  mergeMealTypes,
  parseBackup,
} from '../utils/backup';
import { Icon } from './Icon';

const LANGUAGES: { value: Language; labelKey: 'languageHebrew' | 'languageEnglish' }[] = [
  { value: 'he', labelKey: 'languageHebrew' },
  { value: 'en', labelKey: 'languageEnglish' },
];

/** Language, meal types and backup (FR-003, FR-007, FR-008). */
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
