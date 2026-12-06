import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { Entry, Language, MealType } from './types';
import { I18nProvider, createI18n, directionOf } from './i18n/i18n';
import {
  defaultMealTypes,
  getCachedLanguage,
  getLanguage,
  getMealTypes,
  setLanguage as saveLanguage,
  setMealTypes as saveMealTypes,
} from './data/settings';
import { startOfDay } from './utils/dates';
import { DayView } from './components/DayView';
import { CalendarView } from './components/CalendarView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { EntryEditor } from './components/EntryEditor';
import { Header, type View } from './components/Header';

export function App() {
  const [language, setLanguage] = useState<Language>(getCachedLanguage);
  const [mealTypes, setMealTypes] = useState<MealType[]>(defaultMealTypes);
  const [view, setView] = useState<View>('day');
  const [day, setDay] = useState(() => startOfDay(Date.now()));
  const [editing, setEditing] = useState<Entry | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const messageTimer = useRef<ReturnType<typeof setTimeout>>();

  // Load persisted settings once.
  useEffect(() => {
    getLanguage().then(setLanguage, () => undefined);
    getMealTypes().then(setMealTypes, () => undefined);
  }, []);

  // Keep the document language, direction and title in sync (FR-008).
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = directionOf(language);
    document.title = createI18n(language).t('appTitle');
  }, [language]);

  const showMessage = useCallback((text: string) => {
    setMessage(text);
    clearTimeout(messageTimer.current);
    messageTimer.current = setTimeout(() => setMessage(null), 2500);
  }, []);

  const dataChanged = useCallback(() => setDataVersion((v) => v + 1), []);

  const changeLanguage = (next: Language) => {
    setLanguage(next);
    saveLanguage(next).catch(() => showMessage(createI18n(next).t('errorGeneric')));
  };

  const changeMealTypes = (next: MealType[]) => {
    setMealTypes(next);
    saveMealTypes(next).catch(() => showMessage(createI18n(language).t('errorGeneric')));
  };

  const navigate = (next: View) => {
    setView(next);
    window.scrollTo(0, 0);
  };

  return (
    <I18nProvider language={language}>
      <Header view={view} onNavigate={navigate} />
      <main id="main" class="main">
        {view === 'day' && (
          <DayView
            day={day}
            onDayChange={setDay}
            mealTypes={mealTypes}
            dataVersion={dataVersion}
            onDataChanged={dataChanged}
            onEdit={setEditing}
            onOpenCalendar={() => navigate('calendar')}
            onMessage={showMessage}
          />
        )}
        {view === 'calendar' && (
          <CalendarView
            selectedDay={day}
            onSelectDay={setDay}
            onShowInDiary={(d) => {
              setDay(d);
              navigate('day');
            }}
            mealTypes={mealTypes}
            dataVersion={dataVersion}
            onEdit={setEditing}
          />
        )}
        {view === 'search' && (
          <SearchView mealTypes={mealTypes} dataVersion={dataVersion} onEdit={setEditing} />
        )}
        {view === 'settings' && (
          <SettingsView
            language={language}
            onLanguageChange={changeLanguage}
            mealTypes={mealTypes}
            onMealTypesChange={changeMealTypes}
            onDataChanged={dataChanged}
            onMessage={showMessage}
          />
        )}
      </main>

      {editing && (
        <EntryEditor
          entry={editing}
          mealTypes={mealTypes}
          onClose={() => setEditing(null)}
          onChanged={(text) => {
            dataChanged();
            showMessage(text);
          }}
        />
      )}

      <div class="toast" role="status" aria-live="polite" data-visible={message !== null}>
        {message}
      </div>
    </I18nProvider>
  );
}
