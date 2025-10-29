'use client';

import { useEffect, useMemo } from 'react';
import DistrictMap from '@/components/maps/DistrictMap';
import InfoSidebar from '@/components/panels/InfoSidebar';
import TopDistrictBar from '@/components/charts/TopDistrictBar';
import { createColorStops } from '@/lib/colors';
import { formatPercent, formatTWh } from '@/lib/formats';
import type { DistrictEnergyFeature } from '@/lib/types';
import {
  selectFeatures,
  selectSelectedFeature,
  useDistrictStore,
} from '@/stores/useDistrictStore';

type OverviewSectionProps = {
  initialFeatures: DistrictEnergyFeature[];
};

type SummaryMetric = {
  label: string;
  helper: string;
  value: string;
};

type EnergyLegendProps = {
  min: number;
  max: number;
  stops: Array<[number, string]>;
};

function EnergyLegend({ min, max, stops }: EnergyLegendProps) {
  return (
    <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-muted/60 bg-white/70 px-4 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-slate-600 transition-colors duration-300 dark:border-slate-700/70 dark:bg-slate-900/60 dark:text-slate-300">
      <span>Energy Scale</span>
      <div className="flex items-center gap-3 text-[10px] font-normal normal-case tracking-[0.08em] text-slate-500 dark:text-slate-400">
        <div className="flex h-2 flex-1 overflow-hidden rounded-full">
          {stops.map(([value, color], index) => (
            <span
              key={`legend-stop-${value}-${index}`}
              style={{ background: color, width: `${100 / stops.length}%` }}
              className="h-full"
            />
          ))}
        </div>
        <span className="tabular-nums">{formatTWh(min)}</span>
        <span className="tabular-nums">{formatTWh(max)}</span>
      </div>
    </div>
  );
}

function SummaryCard({ label, helper, value }: SummaryMetric) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-muted bg-white/70 p-5 shadow-sm transition-colors duration-300 hover:bg-white dark:border-slate-700/80 dark:bg-slate-900/60 dark:hover:bg-slate-900">
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">{label}</span>
        <span className="text-2xl font-semibold tabular-nums text-slate-900 transition-colors duration-300 group-hover:text-sky-600 dark:text-slate-50 dark:group-hover:text-sky-300">
          {value}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">{helper}</span>
      </div>
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-0 transition duration-300 group-hover:ring-1 group-hover:ring-sky-200/60 dark:group-hover:ring-sky-500/40" />
    </div>
  );
}

function computeSummary(features: DistrictEnergyFeature[]) {
  if (!features.length) {
    return {
      total: 0,
      mean: 0,
      top: undefined,
      bottom: undefined,
      metrics: [],
    } as {
      total: number;
      mean: number;
      top?: DistrictEnergyFeature;
      bottom?: DistrictEnergyFeature;
      metrics: SummaryMetric[];
    };
  }

  const total = features.reduce((sum, feature) => sum + feature.properties.energy_twh, 0);
  const mean = total / features.length;
  const sorted = [...features].sort((a, b) => b.properties.energy_twh - a.properties.energy_twh);
  const top = sorted[0];
  const bottom = sorted.at(-1);
  const share = top ? (top.properties.energy_twh / total) * 100 : 0;

  const metrics: SummaryMetric[] = [
    {
      label: 'TOTAL ENERGY',
      helper: 'Sum of all districts',
      value: formatTWh(total),
    },
    {
      label: 'AVERAGE / DISTRICT',
      helper: 'Mean estimated demand',
      value: formatTWh(mean),
    },
    {
      label: 'TOP DISTRICT SHARE',
      helper: top ? top.properties.shapeName : '—',
      value: top ? formatPercent(share) : '—',
    },
    {
      label: 'LOWEST DISTRICT',
      helper: bottom ? bottom.properties.shapeName : '—',
      value: bottom ? formatTWh(bottom.properties.energy_twh) : '—',
    },
  ];

  return { total, mean, top, bottom, metrics };
}

export default function OverviewSection({ initialFeatures }: OverviewSectionProps) {
  const setFeatures = useDistrictStore((state) => state.setFeatures);
  const features = useDistrictStore(selectFeatures);
  const selected = useDistrictStore(selectSelectedFeature);

  useEffect(() => {
    setFeatures(initialFeatures);
  }, [initialFeatures, setFeatures]);

  const { total, mean, metrics } = useMemo(() => computeSummary(features), [features]);
  const energyRange = useMemo(() => {
    const values = features.map((feature) => feature.properties.energy_twh);
    if (!values.length) {
      return { min: 0, max: 0 };
    }
    return { min: Math.min(...values), max: Math.max(...values) };
  }, [features]);
  const colorStops = useMemo(() => createColorStops(energyRange.min, energyRange.max, 7), [energyRange]);

  return (
    <section className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Sri Lanka</p>
        <h1 className="text-3xl font-semibold text-slate-900 transition-colors duration-300 dark:text-slate-50">
          District Energy Intelligence Panel
        </h1>
        <p className="max-w-2xl text-sm text-slate-600 transition-colors duration-300 dark:text-slate-400">
          Explore district-level synthetic electricity demand, compare leaders, and track how local performance stacks against
          national benchmarks.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <SummaryCard key={metric.label} {...metric} />
        ))}
      </div>

      <div className="flex flex-col overflow-hidden rounded-3xl border border-muted bg-white/80 shadow-sm transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-1 border-b border-slate-200/60 px-5 py-4 dark:border-slate-700/60">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 transition-colors duration-300 dark:text-slate-100">
                Interactive Choropleth Map
              </h2>
              <p className="text-xs text-slate-500 transition-colors duration-300 dark:text-slate-400">
                Hover a district to inspect demand. Click to reveal the insights below.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {features.length} districts
            </span>
          </div>
        </div>
        <div className="px-3 pb-3 pt-4 sm:px-6">
          <div className="w-full overflow-hidden rounded-2xl bg-slate-100/60 shadow-inner ring-1 ring-inset ring-transparent transition-colors duration-300 dark:bg-slate-800/60">
            <div className="w-full aspect-[16/9] md:aspect-[18/10]">
              <DistrictMap totalEnergy={total} colorStops={colorStops} />
            </div>
          </div>
          <EnergyLegend stops={colorStops} min={energyRange.min} max={energyRange.max} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <InfoSidebar totalEnergy={total} meanEnergy={mean} selected={selected} />
        <div className="h-full">
          <TopDistrictBar features={features} totalEnergy={total} />
        </div>
      </div>
    </section>
  );
}

