'use client';

import { useMemo, useState } from 'react';
import ForecastBands from '@/components/charts/ForecastBands';
import LoadHeatmap from '@/components/charts/LoadHeatmap';
import ScenarioPanel from '@/features/scenarios/ScenarioPanel';
import type { DistrictGeoJSONFeature, EmberDemandPoint, ForecastPoint } from '@/lib/types';
import { resampleDemandToHourly } from '@/lib/demand';

const HORIZON_OPTIONS = [24, 48, 72, 168] as const;

type OverviewSectionProps = {
  demand: EmberDemandPoint[];
  demandRange?: { min?: number; max?: number };
  districts: DistrictGeoJSONFeature[];
};

export function OverviewSection({ demand, demandRange, districts }: OverviewSectionProps) {
  const [horizon, setHorizon] = useState<number>(72);

  const forecastPoints = useMemo(() => resampleDemandToHourly(demand, horizon, demandRange), [demand, demandRange, horizon]);
  const issuedAt = demand.at(-1)?.date ? `${demand.at(-1)!.date}-01T00:00:00Z` : new Date().toISOString();

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Demand outlook</h2>
            <p className="text-xs text-slate-500">Resampled from Ember monthly demand • Issued {demand.at(-1)?.date ?? 'n/a'}</p>
          </div>
          <fieldset className="flex items-center gap-2" aria-label="Select demand horizon">
            {HORIZON_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setHorizon(option)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  horizon === option
                    ? 'border-sky-500 bg-sky-50 text-sky-700'
                    : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                }`}
              >
                {option}h
              </button>
            ))}
          </fieldset>
        </div>
        <div className="min-h-[360px]">
          <ForecastBands data={forecastPoints} issuedAt={issuedAt} modelVersion="Ember monthly" horizonHours={horizon} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="text-base font-semibold text-slate-900">District Heatmap</h3>
          <p className="text-xs text-slate-500">Hover a district to inspect load and YoY deltas.</p>
          <div className="mt-4">
            <LoadHeatmap features={districts} />
          </div>
        </div>
        <ScenarioPanel baseline={forecastPoints} />
      </div>
    </section>
  );
}

export default OverviewSection;
