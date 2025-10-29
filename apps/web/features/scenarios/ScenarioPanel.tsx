'use client';

import { useMemo, useState } from 'react';
import { formatPercent, formatTWh } from '@/lib/formats';
import type { DistrictEnergyFeature } from '@/lib/types';
import { useDistrictData } from '@/stores/district-data';

type ScenarioFeature = {
  baseline: DistrictEnergyFeature;
  scenarioValue: number;
};

function ScenarioMetric({ label, baseline, scenario }: { label: string; baseline: number; scenario: number }) {
  const delta = scenario - baseline;
  const percent = baseline === 0 ? 0 : (delta / baseline) * 100;
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-white p-3">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <div className="flex items-baseline gap-3">
        <span className="text-lg font-semibold tabular-nums text-slate-900">{formatTWh(baseline)}</span>
        <span className="text-sm tabular-nums text-sky-700">{formatTWh(scenario)} ({formatPercent(percent)})</span>
      </div>
    </div>
  );
}

export default function ScenarioPanel() {
  const { features, isLoading, error, refresh } = useDistrictData();
  const [nationalDelta, setNationalDelta] = useState(0);
  const [growthFocus, setGrowthFocus] = useState(0);

  const baselineTotal = useMemo(() => features.reduce((sum, feature) => sum + feature.properties.energy_twh, 0), [features]);

  const scenario = useMemo(() => {
    if (features.length === 0) return [] as ScenarioFeature[];
    const topFive = new Set(
      [...features]
        .sort((a, b) => b.properties.energy_twh - a.properties.energy_twh)
        .slice(0, 5)
        .map((feature) => feature.properties.shapeISO),
    );

    return features.map((feature) => {
      let multiplier = 1 + nationalDelta / 100;
      if (topFive.has(feature.properties.shapeISO)) {
        multiplier *= 1 + growthFocus / 100;
      } else {
        multiplier *= 1 - growthFocus / 200;
      }
      const adjusted = Number((feature.properties.energy_twh * multiplier).toFixed(2));
      return { baseline: feature, scenarioValue: adjusted } satisfies ScenarioFeature;
    });
  }, [features, nationalDelta, growthFocus]);

  const scenarioTotal = useMemo(() => scenario.reduce((sum, item) => sum + item.scenarioValue, 0), [scenario]);

  const peakBaseline = useMemo(() => {
    if (features.length === 0) return undefined;
    return [...features].sort((a, b) => b.properties.energy_twh - a.properties.energy_twh)[0];
  }, [features]);

  const peakScenario = useMemo(() => {
    if (scenario.length === 0) return undefined;
    return [...scenario].sort((a, b) => b.scenarioValue - a.scenarioValue)[0];
  }, [scenario]);

  if (error) {
    return (
      <section className="flex flex-col gap-4 rounded-lg border border-rose-200 bg-rose-50 p-6 text-rose-700">
        <div className="text-sm font-medium">Unable to load district data: {error}</div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex w-fit items-center justify-center rounded-full border border-rose-600 px-4 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          Retry loading data
        </button>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4">
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-slate-900">Scenario simulator</h2>
        <p className="text-xs text-slate-500">Adjust growth assumptions to explore district-level demand changes.</p>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm text-slate-700">
          National demand change (%)
          <input
            type="range"
            min={-20}
            max={20}
            step={1}
            value={nationalDelta}
            onChange={(event) => setNationalDelta(Number(event.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-sky-600"
          />
          <span className="text-xs text-slate-500">{nationalDelta}%</span>
        </label>
        <label className="flex flex-col gap-2 text-sm text-slate-700">
          Focus top 5 districts (%)
          <input
            type="range"
            min={-15}
            max={15}
            step={1}
            value={growthFocus}
            onChange={(event) => setGrowthFocus(Number(event.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-sky-600"
          />
          <span className="text-xs text-slate-500">{growthFocus}%</span>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <ScenarioMetric label="Total energy" baseline={baselineTotal} scenario={scenarioTotal} />
        <ScenarioMetric
          label="Peak district"
          baseline={peakBaseline ? peakBaseline.properties.energy_twh : 0}
          scenario={peakScenario ? peakScenario.scenarioValue : 0}
        />
        <ScenarioMetric
          label="Average district"
          baseline={features.length ? baselineTotal / features.length : 0}
          scenario={scenario.length ? scenarioTotal / scenario.length : 0}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="w-2/6 pb-2">District</th>
              <th className="w-1/6 pb-2 text-right">Baseline</th>
              <th className="w-1/6 pb-2 text-right">Scenario</th>
              <th className="w-1/6 pb-2 text-right">Δ (TWh)</th>
              <th className="w-1/6 pb-2 text-right">Δ (%)</th>
            </tr>
          </thead>
          <tbody>
            {scenario.map(({ baseline, scenarioValue }) => {
              const delta = scenarioValue - baseline.properties.energy_twh;
              const percent = baseline.properties.energy_twh === 0 ? 0 : (delta / baseline.properties.energy_twh) * 100;
              return (
                <tr key={baseline.properties.shapeISO} className="border-t border-slate-200">
                  <td className="py-2 pr-2 text-slate-700">{baseline.properties.shapeName}</td>
                  <td className="py-2 text-right tabular-nums text-slate-500">{formatTWh(baseline.properties.energy_twh)}</td>
                  <td className="py-2 text-right tabular-nums text-slate-900">{formatTWh(scenarioValue)}</td>
                  <td className="py-2 text-right tabular-nums text-slate-600">{formatTWh(delta)}</td>
                  <td className="py-2 text-right tabular-nums text-slate-600">{formatPercent(percent)}</td>
                </tr>
              );
            })}
            {scenario.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-slate-500">
                  {isLoading ? 'Loading scenario data…' : 'No district data available.'}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
