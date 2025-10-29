'use client';

import { useMemo } from 'react';
import LoadHeatmap from '@/components/charts/LoadHeatmap';
import { formatPercent, formatTWh } from '@/lib/formats';
import type { DistrictEnergyFeature } from '@/lib/types';
import { useDistrictData } from '@/stores/district-data';

type SummaryCardProps = {
  label: string;
  value: string;
  helper?: string;
};

function SummaryCard({ label, value, helper }: SummaryCardProps) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <span className="text-2xl font-semibold tabular-nums text-slate-900">{value}</span>
      {helper ? <span className="text-xs text-slate-500">{helper}</span> : null}
    </div>
  );
}

function computeShare(top: DistrictEnergyFeature | undefined, total: number): string {
  if (!top || total === 0) {
    return '—';
  }
  const share = (top.properties.energy_twh / total) * 100;
  return formatPercent(share);
}

export default function OverviewSection() {
  const { features, isLoading, error, refresh } = useDistrictData();

  const { totalEnergy, meanEnergy, topDistrict, bottomDistrict } = useMemo(() => {
    if (features.length === 0) {
      return {
        totalEnergy: 0,
        meanEnergy: 0,
        topDistrict: undefined,
        bottomDistrict: undefined,
      } as {
        totalEnergy: number;
        meanEnergy: number;
        topDistrict?: DistrictEnergyFeature;
        bottomDistrict?: DistrictEnergyFeature;
      };
    }
    const total = features.reduce((sum, feature) => sum + feature.properties.energy_twh, 0);
    const mean = total / features.length;
    const sorted = [...features].sort((a, b) => b.properties.energy_twh - a.properties.energy_twh);
    return {
      totalEnergy: total,
      meanEnergy: mean,
      topDistrict: sorted[0],
      bottomDistrict: sorted.at(-1),
    };
  }, [features]);

  if (error) {
    return (
      <section className="flex flex-col gap-4 rounded-lg border border-rose-200 bg-rose-50 p-6 text-rose-700">
        <header className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">District energy overview</h2>
          <p className="text-xs">Unable to load GeoBoundaries dataset: {error}</p>
        </header>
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
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-900">Sri Lanka District Energy Overview</h2>
        <p className="text-xs text-slate-500">Sourced from GeoBoundaries ADM2 dataset with synthetic energy estimates.</p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total estimated use"
          value={features.length ? formatTWh(totalEnergy) : 'Loading…'}
          helper="Sum of all district values"
        />
        <SummaryCard
          label="Average per district"
          value={features.length ? formatTWh(meanEnergy) : 'Loading…'}
          helper="Arithmetic mean"
        />
        <SummaryCard
          label="Top district share"
          value={features.length ? computeShare(topDistrict, totalEnergy) : 'Loading…'}
          helper={topDistrict ? topDistrict.properties.shapeName : undefined}
        />
        <SummaryCard
          label="Lowest district"
          value={bottomDistrict ? formatTWh(bottomDistrict.properties.energy_twh) : features.length ? '—' : 'Loading…'}
          helper={bottomDistrict ? bottomDistrict.properties.shapeName : undefined}
        />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Choropleth map</h3>
            <p className="text-xs text-slate-500">Hover a district to inspect estimated energy demand.</p>
          </div>
          {isLoading ? <span className="text-xs text-slate-500">Loading GeoJSON…</span> : null}
        </div>
        <div className="mt-4">
          <LoadHeatmap features={features} />
        </div>
      </div>
    </section>
  );
}
