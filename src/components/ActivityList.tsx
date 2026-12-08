import type { Activity } from '../types';
import { useI18n, type I18n } from '../i18n/i18n';

/** Duration and distance, e.g. "45 min · 5 km"; empty when neither is set. */
export function activityDetails(activity: Activity, i18n: I18n): string {
  const parts: string[] = [];
  if (activity.durationMin) parts.push(i18n.formatDuration(activity.durationMin));
  if (activity.distanceKm) parts.push(i18n.formatDistance(activity.distanceKm));
  return parts.join(' · ');
}

/** Activities sorted by time ascending (FR-010). */
export function ActivityList(props: {
  activities: Activity[];
  onEdit: (activity: Activity) => void;
}) {
  const i18n = useI18n();
  if (props.activities.length === 0) return null;
  const sorted = [...props.activities].sort(
    (a, b) => a.doneAt - b.doneAt || a.createdAt - b.createdAt,
  );
  return (
    <ul class="entry-list">
      {sorted.map((activity) => {
        const details = activityDetails(activity, i18n);
        return (
          <li key={activity.id}>
            <button
              type="button"
              class="entry-card card activity-card"
              onClick={() => props.onEdit(activity)}
            >
              <span class="entry-head">
                <time class="entry-time" dateTime={new Date(activity.doneAt).toISOString()}>
                  {i18n.formatTime(activity.doneAt)}
                </time>
                {details && <span class="activity-details">{details}</span>}
              </span>
              <span class="entry-text" dir="auto">
                {activity.text}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
