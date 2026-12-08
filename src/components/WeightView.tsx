import { useEffect, useRef, useState } from 'preact/hooks';
import type { WeightRecord } from '../types';
import { useI18n } from '../i18n/i18n';
import type { StringKey } from '../i18n/strings';
import { getAllWeights } from '../data/weights';
import { useAsync } from '../hooks';
import {
  chartGeometry,
  dayOfDate,
  rangeDomain,
  recordsInDomain,
  type ChartLayout,
  type WeightRange,
} from '../utils/weightChart';
import { Icon } from './Icon';

const RANGES: { value: WeightRange; labelKey: StringKey }[] = [
  { value: 'month', labelKey: 'weightRangeMonth' },
  { value: '3months', labelKey: 'weightRange3Months' },
  { value: 'year', labelKey: 'weightRangeYear' },
  { value: 'all', labelKey: 'weightRangeAll' },
];

const CHART_HEIGHT = 220;

/** Width of an element, following resizes (falls back to a fixed width without ResizeObserver). */
function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry?.contentRect.width ?? 0);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

function WeightChart(props: { records: WeightRecord[]; domain: { start: number; end: number } }) {
  const i18n = useI18n();
  const { ref, width } = useWidth(480);
  const layout: ChartLayout = {
    width,
    height: CHART_HEIGHT,
    left: 44,
    right: width - 14,
    top: 14,
    bottom: CHART_HEIGHT - 30,
  };
  const geometry = chartGeometry(props.records, props.domain, layout);
  const rtl = i18n.dir === 'rtl';
  const withYear =
    new Date(props.domain.start).getFullYear() !== new Date(props.domain.end).getFullYear();
  const label = i18n.t('weightChartLabel', {
    count: props.records.length,
    from: i18n.formatShortDate(props.domain.start, true),
    to: i18n.formatShortDate(props.domain.end, true),
  });

  return (
    <div ref={ref} class="weight-chart">
      <svg
        role="img"
        aria-label={label}
        width={width}
        height={CHART_HEIGHT}
        viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
        dir="ltr"
      >
        {geometry.yTicks.map((tick) => (
          <g key={tick.kg}>
            <line class="chart-grid" x1={layout.left} x2={layout.right} y1={tick.y} y2={tick.y} />
            <text class="chart-label" x={layout.left - 6} y={tick.y + 4} text-anchor="end">
              {i18n.formatKg(tick.kg)}
            </text>
          </g>
        ))}
        {/* Dates keep the language's word order; anchors are logical, so swap them in RTL. */}
        <text
          class="chart-label"
          x={layout.left}
          y={CHART_HEIGHT - 8}
          direction={i18n.dir}
          text-anchor={rtl ? 'end' : 'start'}
        >
          {i18n.formatShortDate(props.domain.start, withYear)}
        </text>
        <text
          class="chart-label"
          x={layout.right}
          y={CHART_HEIGHT - 8}
          direction={i18n.dir}
          text-anchor={rtl ? 'start' : 'end'}
        >
          {i18n.formatShortDate(props.domain.end, withYear)}
        </text>
        {geometry.path && <path class="chart-line" d={geometry.path} />}
        {geometry.points.map((p) => (
          <circle key={p.record.date} class="chart-dot" cx={p.x} cy={p.y} r={4} />
        ))}
      </svg>
    </div>
  );
}

/** Weight graph and records (FR-011). Neutral: no goals, trends or colours that judge. */
export function WeightView(props: {
  dataVersion: number;
  onAdd: () => void;
  onEdit: (record: WeightRecord) => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const [range, setRange] = useState<WeightRange>('3months');
  const all = useAsync(getAllWeights, [props.dataVersion]);
  const domain = rangeDomain(range, all ?? []);
  const records = recordsInDomain(all ?? [], domain);

  return (
    <section class="weight-view" aria-labelledby="weight-view-title">
      <h2 id="weight-view-title" class="visually-hidden">
        {t('weightGraph')}
      </h2>
      <div class="weight-toolbar">
        <div class="segmented" role="group" aria-label={t('weightRangeLabel')}>
          {RANGES.map((r) => (
            <button
              type="button"
              key={r.value}
              class="segment"
              aria-pressed={range === r.value}
              onClick={() => setRange(r.value)}
            >
              {t(r.labelKey)}
            </button>
          ))}
        </div>
        <button type="button" class="button button-primary" onClick={props.onAdd}>
          <Icon name="plus" size={18} />
          {t('weightAdd')}
        </button>
      </div>

      {all && (
        <div class="card weight-card">
          {records.length === 0 ? (
            <p class="empty">{t('weightEmpty')}</p>
          ) : (
            <WeightChart records={records} domain={domain} />
          )}
        </div>
      )}

      {records.length > 0 && (
        <section aria-labelledby="weight-list-title">
          <h3 id="weight-list-title" class="group-title">
            {t('weightListTitle')}
          </h3>
          <ul class="weight-list card">
            {[...records].reverse().map((record) => (
              <li key={record.date}>
                <button type="button" class="weight-row" onClick={() => props.onEdit(record)}>
                  <span>{i18n.formatDay(dayOfDate(record.date))}</span>
                  <span class="weight-value">{i18n.formatWeight(record.kg)}</span>
                  {record.note && (
                    <span class="weight-note" dir="auto">
                      {record.note}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
