import { useI18n } from '../i18n/i18n';
import type { StringKey } from '../i18n/strings';
import { Icon, type IconName } from './Icon';

export type View = 'day' | 'calendar' | 'search' | 'settings' | 'weight';

const NAV: { view: Exclude<View, 'day' | 'weight'>; icon: IconName; label: StringKey }[] = [
  { view: 'calendar', icon: 'calendar', label: 'navCalendar' },
  { view: 'search', icon: 'search', label: 'navSearch' },
  { view: 'settings', icon: 'settings', label: 'navSettings' },
];

const TITLES: Record<View, StringKey> = {
  day: 'appTitle',
  calendar: 'calendarTitle',
  search: 'searchTitle',
  settings: 'settingsTitle',
  weight: 'weightGraph',
};

export function Header(props: { view: View; onNavigate: (view: View) => void }) {
  const { t } = useI18n();
  return (
    <header class="header">
      <div class="header-inner">
        {props.view !== 'day' && (
          <button
            type="button"
            class="icon-button"
            aria-label={t('navBack')}
            title={t('navBack')}
            onClick={() => props.onNavigate('day')}
          >
            <Icon name="back" class="flip-rtl" />
          </button>
        )}
        <h1 class="header-title">{t(TITLES[props.view])}</h1>
        <nav class="header-nav" aria-label={t('appTitle')}>
          {NAV.map((item) => (
            <button
              type="button"
              key={item.view}
              class="icon-button"
              aria-label={t(item.label)}
              title={t(item.label)}
              aria-current={props.view === item.view ? 'page' : undefined}
              onClick={() => props.onNavigate(item.view)}
            >
              <Icon name={item.icon} />
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
