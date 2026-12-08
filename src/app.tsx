import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { Activity, Entry, Features, Language, MealType, WeightRecord } from './types';
import { DEFAULT_FEATURES } from './types';
import { I18nProvider, createI18n, directionOf } from './i18n/i18n';
import {
  defaultMealTypes,
  getCachedLanguage,
  getFeatures,
  getLanguage,
  setFeatures as saveFeatures,
  getMealTypes,
  setLanguage as saveLanguage,
  setMealTypes as saveMealTypes,
} from './data/settings';
import { startOfDay, toDateInputValue } from './utils/dates';
import { DayView } from './components/DayView';
import { CalendarView } from './components/CalendarView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { EntryEditor } from './components/EntryEditor';
import { Header, type View } from './components/Header';
import { ActivityEditor } from './components/ActivityEditor';
import { WeightEditor } from './components/WeightEditor';
import { WeightView } from './components/WeightView';

export function App() {
  const [language, setLanguage] = useState<Language>(getCachedLanguage);
  const [mealTypes, setMealTypes] = useState<MealType[]>(defaultMealTypes);
  const [view, setView] = useState<View>('day');
  const [day, setDay] = useState(() => startOfDay(Date.now()));
  const [editing, setEditing] = useState<Entry | null>(null);
  const [features, setFeatures] = useState<Features>(DEFAULT_FEATURES);
  const [editingActivity, setEditingActivity] = useState<{
    activity?: Activity;
    day: number;
  } | null>(null);
  const [editingWeight, setEditingWeight] = useState<{
    record?: WeightRecord;
    date: string;
  } | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const messageTimer = useRef<ReturnType<typeof setTimeout>>();
  /** Set once the user changes the trackers, so a late initial load does not undo it. */
  const featuresChanged = useRef(false);

  // Load persisted settings once.
  useEffect(() => {
    getLanguage().then(setLanguage, () => undefined);
    getMealTypes().then(setMealTypes, () => undefined);
    getFeatures().then(
      (loaded) => {
        if (!featuresChanged.current) setFeatures(loaded);
      },
      () => undefined,
    );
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

  const changeFeatures = (next: Features) => {
    featuresChanged.current = true;
    setFeatures(next);
    saveFeatures(next).catch(() => showMessage(createI18n(language).t('errorGeneric')));
  };

  const changed = (text: string) => {
    dataChanged();
    showMessage(text);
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
            features={features}
            onEditActivity={(activity, d) => setEditingActivity({ activity, day: d })}
            onEditWeight={(record, date) => setEditingWeight({ record, date })}
            onOpenWeight={() => navigate('weight')}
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
          <SearchView
            mealTypes={mealTypes}
            dataVersion={dataVersion}
            onEdit={setEditing}
            searchActivities={features.activity}
            onEditActivity={(activity) =>
              setEditingActivity({ activity, day: startOfDay(activity.doneAt) })
            }
          />
        )}
        {view === 'settings' && (
          <SettingsView
            language={language}
            onLanguageChange={changeLanguage}
            mealTypes={mealTypes}
            onMealTypesChange={changeMealTypes}
            features={features}
            onFeaturesChange={changeFeatures}
            onDataChanged={dataChanged}
            onMessage={showMessage}
          />
        )}
        {view === 'weight' && (
          <WeightView
            dataVersion={dataVersion}
            onAdd={() => setEditingWeight({ date: toDateInputValue(Date.now()) })}
            onEdit={(record) => setEditingWeight({ record, date: record.date })}
          />
        )}
      </main>

      {editing && (
        <EntryEditor
          entry={editing}
          mealTypes={mealTypes}
          onClose={() => setEditing(null)}
          onChanged={changed}
        />
      )}

      {editingActivity && (
        <ActivityEditor
          activity={editingActivity.activity}
          day={editingActivity.day}
          onClose={() => setEditingActivity(null)}
          onChanged={changed}
        />
      )}

      {editingWeight && (
        <WeightEditor
          record={editingWeight.record}
          date={editingWeight.date}
          onClose={() => setEditingWeight(null)}
          onChanged={changed}
        />
      )}

      <div class="toast" role="status" aria-live="polite" data-visible={message !== null}>
        {message}
      </div>
    </I18nProvider>
  );
}
