'use client';

import { useMemo, useState } from 'react';
import { formatPercent, formatTWh } from '@/lib/formats';
import type { DistrictEnergyFeature } from '@/lib/types';
import { useDistrictData } from '@/stores/district-data';
import { DivergingMicroBar, LinearMicroBar } from '@/components/ui/micro-bar';
import { getColumnStats } from '@/lib/stats';

type ScenarioFeature = {
  baseline: DistrictEnergyFeature;
  scenarioValue: number;
};

type SortColumn = 'district' | 'baseline' | 'scenario' | 'delta' | 'percent';
type SortDirection = 'asc' | 'desc';

function ScenarioMetric({ label, baseline, scenario }: { label: string; baseline: number; scenario: number }) {
  const delta = scenario - baseline;
  const percent = baseline === 0 ? 0 : (delta / baseline) * 100;
  return (
    <div className="flex flex-col gap-1 rounded-lg border fc-border fc-surface p-3">
      <span className="text-xs font-medium uppercase tracking-wide fc-text-secondary">{label}</span>
      <div className="flex items-baseline gap-3">
        <span className="text-lg font-semibold tabular-nums fc-text-primary">{formatTWh(baseline)}</span>
        <span className="text-sm tabular-nums fc-text-accent">
          {formatTWh(scenario)} ({formatPercent(percent)})
        </span>
      </div>
    </div>
  );
}

export default function ScenarioPanel() {
  const { features, isLoading, error, refresh } = useDistrictData();
  const [nationalDelta, setNationalDelta] = useState(0);
  const [growthFocus, setGrowthFocus] = useState(0);
  const [sortColumn, setSortColumn] = useState<SortColumn>('baseline');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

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

  const tableRows = useMemo(() => {
    return scenario.map((entry) => {
      const baselineValue = entry.baseline.properties.energy_twh;
      const delta = entry.scenarioValue - baselineValue;
      const percent = baselineValue === 0 ? 0 : (delta / baselineValue) * 100;
      return {
        iso: entry.baseline.properties.shapeISO,
        name: entry.baseline.properties.shapeName,
        baselineValue,
        scenarioValue: entry.scenarioValue,
        delta,
        percent,
      };
    });
  }, [scenario]);

  const sortedRows = useMemo(() => {
    const rows = [...tableRows];
    rows.sort((a, b) => {
      let comparison = 0;
      if (sortColumn === 'district') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortColumn === 'baseline') {
        comparison = a.baselineValue - b.baselineValue;
      } else if (sortColumn === 'scenario') {
        comparison = a.scenarioValue - b.scenarioValue;
      } else if (sortColumn === 'delta') {
        comparison = a.delta - b.delta;
      } else {
        comparison = a.percent - b.percent;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    return rows;
  }, [tableRows, sortColumn, sortDirection]);

  const baselineStats = useMemo(() => getColumnStats(tableRows, 'baselineValue'), [tableRows]);
  const scenarioStats = useMemo(() => getColumnStats(tableRows, 'scenarioValue'), [tableRows]);
  const deltaStats = useMemo(() => getColumnStats(tableRows, 'delta'), [tableRows]);
  const percentStats = useMemo(() => getColumnStats(tableRows, 'percent'), [tableRows]);

  const handleSort = (column: SortColumn) => {
    setSortColumn((currentColumn) => {
      if (currentColumn === column) {
        setSortDirection((currentDirection) => (currentDirection === 'asc' ? 'desc' : 'asc'));
        return currentColumn;
      }
      setSortDirection('desc');
      return column;
    });
  };

  const sortIndicator = (column: SortColumn) => {
    if (sortColumn !== column) return '';
    return sortDirection === 'asc' ? ' ^' : ' v';
  };

  const scenarioAverage = useMemo(
    () => (scenario.length ? scenarioTotal / scenario.length : 0),
    [scenario.length, scenarioTotal],
  );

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
    <section className="flex flex-col gap-4 rounded-lg fc-surface p-4">
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-semibold fc-text-primary">Scenario simulator</h2>
        <p className="text-xs fc-text-tertiary">Adjust growth assumptions to explore district-level demand changes.</p>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm fc-text-primary">
          National demand change (%)
          <input
            type="range"
            min={-20}
            max={20}
            step={1}
            value={nationalDelta}
            onChange={(event) => setNationalDelta(Number(event.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full fc-slider-track fc-accent"
          />
          <span className="text-xs fc-text-tertiary">{nationalDelta}%</span>
        </label>
        <label className="flex flex-col gap-2 text-sm fc-text-primary">
          Focus top 5 districts (%)
          <input
            type="range"
            min={-15}
            max={15}
            step={1}
            value={growthFocus}
            onChange={(event) => setGrowthFocus(Number(event.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full fc-slider-track fc-accent"
          />
          <span className="text-xs fc-text-tertiary">{growthFocus}%</span>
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
          scenario={scenarioAverage}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide fc-text-secondary">
              <th
                className="w-2/6 pb-2 px-6"
                aria-sort={sortColumn === 'district' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => handleSort('district')}
                  className="inline-flex items-center gap-1 uppercase tracking-wide fc-text-secondary"
                >
                  District<span aria-hidden="true">{sortIndicator('district')}</span>
                </button>
              </th>
              <th
                className="w-1/6 pb-2 px-6 text-right"
                aria-sort={sortColumn === 'baseline' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => handleSort('baseline')}
                  className="inline-flex w-full items-center justify-end gap-1 uppercase tracking-wide fc-text-secondary"
                >
                  Baseline<span aria-hidden="true">{sortIndicator('baseline')}</span>
                </button>
              </th>
              <th
                className="w-1/6 pb-2 px-6 text-right"
                aria-sort={sortColumn === 'scenario' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => handleSort('scenario')}
                  className="inline-flex w-full items-center justify-end gap-1 uppercase tracking-wide fc-text-secondary"
                >
                  Scenario<span aria-hidden="true">{sortIndicator('scenario')}</span>
                </button>
              </th>
              <th
                className="w-1/6 pb-2 px-6 text-right"
                aria-sort={sortColumn === 'delta' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => handleSort('delta')}
                  className="inline-flex w-full items-center justify-end gap-1 uppercase tracking-wide fc-text-secondary"
                >
                  Delta (TWh)<span aria-hidden="true">{sortIndicator('delta')}</span>
                </button>
              </th>
              <th
                className="w-1/6 pb-2 px-6 text-right"
                aria-sort={sortColumn === 'percent' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => handleSort('percent')}
                  className="inline-flex w-full items-center justify-end gap-1 uppercase tracking-wide fc-text-secondary"
                >
                  Delta (%)<span aria-hidden="true">{sortIndicator('percent')}</span>
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => {
                const districtLabel = row.name;
                const baselineRange = baselineStats.max - baselineStats.min;
                const scenarioRange = scenarioStats.max - scenarioStats.min;
                const baselinePercentOfRange =
                  Number.isFinite(row.baselineValue) && Number.isFinite(baselineStats.min) && Number.isFinite(baselineStats.max)
                    ? baselineRange === 0
                      ? 100
                      : ((row.baselineValue - baselineStats.min) / (baselineRange || 1)) * 100
                    : null;
                const scenarioPercentOfRange =
                  Number.isFinite(row.scenarioValue) && Number.isFinite(scenarioStats.min) && Number.isFinite(scenarioStats.max)
                    ? scenarioRange === 0
                      ? 100
                      : ((row.scenarioValue - scenarioStats.min) / (scenarioRange || 1)) * 100
                    : null;
                const deltaPercentOfMax =
                  Number.isFinite(deltaStats.maxAbs) && deltaStats.maxAbs !== 0
                    ? (Math.abs(row.delta) / deltaStats.maxAbs) * 100
                    : deltaStats.maxAbs === 0
                    ? 100
                    : null;
                const percentPercentOfMax =
                  Number.isFinite(percentStats.maxAbs) && percentStats.maxAbs !== 0
                    ? (Math.abs(row.percent) / percentStats.maxAbs) * 100
                    : percentStats.maxAbs === 0
                    ? 100
                    : null;
                const baselineBarPercent = row.baselineValue === 0 ? null : baselinePercentOfRange;
                const scenarioBarPercent = row.scenarioValue === 0 ? null : scenarioPercentOfRange;
                const deltaBarPercent = row.delta === 0 ? null : deltaPercentOfMax;
                const percentBarPercent = row.percent === 0 ? null : percentPercentOfMax;
                const hasChange = Number.isFinite(deltaStats.maxAbs) && deltaStats.maxAbs !== 0 && row.delta !== 0;
                const direction = hasChange ? (row.delta > 0 ? 'positive' : 'negative') : 'neutral';
                const deltaTooltip =
                  deltaBarPercent === null
                    ? 'No data'
                    : deltaStats.maxAbs === 0
                    ? `No change · ${formatTWh(row.delta)}`
                    : `${Math.round(deltaPercentOfMax ?? 0)}% of range · ${formatTWh(row.delta)}`;
                const percentTooltip =
                  percentBarPercent === null
                    ? 'No data'
                    : percentStats.maxAbs === 0
                    ? `No change · ${formatPercent(row.percent)}`
                    : `${Math.round(percentPercentOfMax ?? 0)}% of range · ${formatPercent(row.percent)}`;
                const deltaAriaLabel = `${districtLabel} scenario delta ${formatTWh(row.delta)} (${formatPercent(row.percent)}), ${
                  direction === 'positive' ? 'increase' : direction === 'negative' ? 'decrease' : 'no change'
                }, ${
                  deltaBarPercent === null
                    ? 'no comparison bar shown'
                    : deltaStats.maxAbs === 0
                    ? 'all districts unchanged'
                    : `${Math.round(deltaPercentOfMax ?? 0)} percent of the observed change range`
                }.`;
                const percentAriaLabel = `${districtLabel} percent delta ${formatPercent(row.percent)}, ${
                  direction === 'positive' ? 'increase' : direction === 'negative' ? 'decrease' : 'no change'
                }, ${
                  percentBarPercent === null
                    ? 'no comparison bar shown'
                    : percentStats.maxAbs === 0
                    ? 'all districts unchanged'
                    : `${Math.round(percentPercentOfMax ?? 0)} percent of the observed change range`
                }.`;

                return (
                  <tr key={row.iso} className="border-t fc-divider">
                    <td className="py-2 px-6 fc-text-primary">{districtLabel}</td>
                    <td className="py-2 px-6 text-right tabular-nums fc-text-secondary">
                      <div className="flex w-full flex-col items-end gap-1.5">
                        <span>{formatTWh(row.baselineValue)}</span>
                        <LinearMicroBar
                          percent={baselineBarPercent}
                          tooltip={`${
                            baselineBarPercent === null
                              ? 'No data'
                              : `${Math.round(baselinePercentOfRange ?? 0)}% of range · ${formatTWh(row.baselineValue)}`
                          }`}
                          ariaLabel={`${districtLabel} baseline ${formatTWh(row.baselineValue)}, ${
                            baselineBarPercent === null
                              ? 'no comparison bar shown'
                              : `${Math.round(baselinePercentOfRange ?? 0)} percent of the observed range`
                          }.`}
                        />
                      </div>
                    </td>
                    <td className="py-2 px-6 text-right tabular-nums fc-text-primary">
                      <div className="flex w-full flex-col items-end gap-1.5">
                        <span>{formatTWh(row.scenarioValue)}</span>
                        <LinearMicroBar
                          percent={scenarioBarPercent}
                          tooltip={`${
                            scenarioBarPercent === null
                              ? 'No data'
                              : `${Math.round(scenarioPercentOfRange ?? 0)}% of range · ${formatTWh(row.scenarioValue)}`
                          }`}
                          ariaLabel={`${districtLabel} scenario ${formatTWh(row.scenarioValue)}, ${
                            scenarioBarPercent === null
                              ? 'no comparison bar shown'
                              : `${Math.round(scenarioPercentOfRange ?? 0)} percent of the observed range`
                          }.`}
                        />
                      </div>
                    </td>
                    <td className="py-2 px-6 text-right tabular-nums fc-text-tertiary">
                      <div className="flex w-full flex-col items-end gap-1.5">
                        <span>{formatTWh(row.delta)}</span>
                        <DivergingMicroBar
                          percent={deltaBarPercent}
                          direction={direction}
                          ariaLabel={deltaAriaLabel}
                          tooltip={deltaTooltip}
                          neutralBarClassName="bg-white"
                        />
                      </div>
                    </td>
                    <td className="py-2 px-6 text-right tabular-nums fc-text-tertiary">
                      <div className="flex w-full flex-col items-end gap-1.5">
                        <span>{formatPercent(row.percent)}</span>
                        <DivergingMicroBar
                          percent={percentBarPercent}
                          direction={direction}
                          ariaLabel={percentAriaLabel}
                          tooltip={percentTooltip}
                          neutralBarClassName="bg-white"
                        />
                      </div>
                    </td>
                  </tr>
                );
            })}

            {sortedRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 px-6 text-center fc-text-tertiary">
                  {isLoading ? 'Loading scenario data...' : 'No district data available.'}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
