'use client';

import { FormEvent, useMemo, useState } from 'react';
import { formatDelta, formatMegawatts } from '@/lib/formats';
import type { ForecastPoint } from '@/lib/types';

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

type ScenarioPanelProps = {
  baseline: ForecastPoint[];
};

type Metric = {
  label: string;
  baseline: number;
  scenario?: number;
  unit: 'MW' | '%';
};

type ScenarioParams = {
  tempDeltaC: number;
  commercialShiftPct: number;
  holiday: boolean;
};

function Sparkline({ baseline, scenario }: { baseline: number[]; scenario?: number[] }) {
  const width = 260;
  const height = 80;
  const values = scenario ? [...baseline, ...scenario] : baseline;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const scaleX = (index: number, total: number) => (index / Math.max(total - 1, 1)) * width;
  const scaleY = (value: number) => {
    if (max === min) return height / 2;
    return height - ((value - min) / (max - min)) * height;
  };

  const path = (series: number[]) =>
    series
      .map((value, index) => `${index === 0 ? 'M' : 'L'}${scaleX(index, series.length)} ${scaleY(value)}`)
      .join(' ');

  return (
    <svg width={width} height={height} role="img" aria-label="Scenario sparkline" className="w-full">
      <path d={path(baseline)} fill="none" stroke="#0f172a" strokeWidth={2} />
      {scenario ? <path d={path(scenario)} fill="none" stroke="#0284c7" strokeWidth={2} strokeDasharray="4 2" /> : null}
    </svg>
  );
}

function applyScenario(baseline: ForecastPoint[], params: ScenarioParams): ForecastPoint[] {
  const { tempDeltaC, commercialShiftPct, holiday } = params;
  const tempEffect = tempDeltaC * 0.6;
  const commercialEffect = (commercialShiftPct / 10) * -0.4;
  const holidayMultiplier = holiday ? 0.98 : 1;

  return baseline.map((point) => {
    const adjustedMean = Math.max(0, (point.mean + tempEffect + commercialEffect) * holidayMultiplier);
    const scale = adjustedMean / Math.max(point.mean, 1);
    return {
      t: point.t,
      mean: Number(adjustedMean.toFixed(2)),
      lo80: Number((point.lo80 * scale).toFixed(2)),
      hi80: Number((point.hi80 * scale).toFixed(2)),
      lo95: Number((point.lo95 * scale).toFixed(2)),
      hi95: Number((point.hi95 * scale).toFixed(2)),
    } satisfies ForecastPoint;
  });
}

export function ScenarioPanel({ baseline }: ScenarioPanelProps) {
  const [params, setParams] = useState<ScenarioParams>({ tempDeltaC: 0, commercialShiftPct: 0, holiday: false });
  const [scenario, setScenario] = useState<ForecastPoint[] | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);

  const metrics: Metric[] = useMemo(() => {
    const current = baseline[0]?.mean ?? 0;
    const peak24 = Math.max(...baseline.slice(0, 24).map((point) => point.mean));
    const energySum = baseline.slice(0, 24).reduce((sum, point) => sum + point.mean, 0);
    const scenarioCurrent = scenario?.[0]?.mean;
    const scenarioPeak = scenario ? Math.max(...scenario.slice(0, 24).map((point) => point.mean)) : undefined;
    const scenarioEnergy = scenario ? scenario.slice(0, 24).reduce((sum, point) => sum + point.mean, 0) : undefined;
    return [
      { label: 'Current mean', baseline: current, scenario: scenarioCurrent, unit: 'MW' },
      { label: 'Peak next 24h', baseline: peak24, scenario: scenarioPeak, unit: 'MW' },
      { label: 'Energy 24h', baseline: energySum, scenario: scenarioEnergy, unit: 'MW' },
    ];
  }, [baseline, scenario]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = applyScenario(baseline, params);
      setScenario(result);
    } finally {
      setSubmitting(false);
    }
  };

  const baselineSeries = baseline.slice(0, 24).map((point) => point.mean);
  const scenarioSeries = scenario?.slice(0, 24).map((point) => point.mean);

  return (
    <section className="flex h-full flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4">
      <header className="flex flex-col gap-1">
        <h3 className="text-base font-semibold text-slate-900">Scenario Simulation</h3>
        <p className="text-xs text-slate-500">Adjust assumptions to stress test the Ember-derived outlook.</p>
      </header>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" aria-label="Scenario controls">
        <label className="flex flex-col gap-2 text-sm text-slate-700">
          Temperature delta (°C)
          <input
            type="range"
            min={-3}
            max={3}
            step={0.5}
            value={params.tempDeltaC}
            onChange={(event) => setParams((prev) => ({ ...prev, tempDeltaC: Number(event.target.value) }))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-sky-600"
          />
          <span className="text-xs text-slate-500">{params.tempDeltaC.toFixed(1)}°C</span>
        </label>
        <label className="flex flex-col gap-2 text-sm text-slate-700">
          Commercial demand shift (%)
          <input
            type="range"
            min={-30}
            max={30}
            step={1}
            value={params.commercialShiftPct}
            onChange={(event) =>
              setParams((prev) => ({ ...prev, commercialShiftPct: clamp(Number(event.target.value), -30, 30) }))
            }
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-sky-600"
          />
          <span className="text-xs text-slate-500">{params.commercialShiftPct.toFixed(0)}%</span>
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={params.holiday}
            onChange={(event) => setParams((prev) => ({ ...prev, holiday: event.target.checked }))}
            className="h-4 w-4 rounded border border-slate-400 text-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          />
          Holiday schedule
        </label>
        <button
          type="submit"
          className="mt-2 inline-flex w-fit items-center justify-center rounded-full border border-sky-600 px-4 py-2 text-sm font-medium text-sky-700 transition hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Calculating…' : 'Apply scenario'}
        </button>
      </form>
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>Baseline vs Scenario KPIs</span>
          <span>{scenario ? 'Scenario ready' : 'Baseline only'}</span>
        </div>
        <div className="grid grid-cols-1 gap-3 text-sm">
          {metrics.map((metric) => {
            const delta = metric.scenario !== undefined ? metric.scenario - metric.baseline : 0;
            const percentDelta = metric.scenario !== undefined && metric.baseline !== 0 ? (delta / metric.baseline) * 100 : 0;
            return (
              <div key={metric.label} className="flex flex-col gap-1 rounded border border-slate-200 bg-white p-3">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{metric.label}</span>
                <div className="flex items-baseline gap-3 text-slate-900">
                  <span className="text-lg font-semibold tabular-nums">{formatMegawatts(metric.baseline)}</span>
                  {metric.scenario !== undefined ? (
                    <span className="text-sm tabular-nums text-sky-700">
                      {formatMegawatts(metric.scenario)} ({formatDelta(delta, { unit: 'MW', sign: true })}, {formatDelta(percentDelta, { unit: '%', sign: true })})
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
        <Sparkline baseline={baselineSeries} scenario={scenarioSeries} />
      </div>
    </section>
  );
}

export default ScenarioPanel;
