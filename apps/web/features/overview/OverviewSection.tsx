'use client';

import { useCallback, useEffect } from 'react';
import ForecastBands from '@/components/charts/ForecastBands';
import LoadHeatmap from '@/components/charts/LoadHeatmap';
import { fetchForecast } from '@/lib/api-client';
import { formatTimestamp } from '@/lib/formats';
import type { DistrictGeoJSONFeature, ForecastResponse } from '@/lib/types';
import { useForecastStore } from '@/stores/useForecastStore';
import { useScenarioStore } from '@/stores/useScenarioStore';
import ScenarioPanel from '@/features/scenarios/ScenarioPanel';

const HORIZON_OPTIONS = [24, 48, 72, 168] as const;

type OverviewSectionProps = {
  initialForecast: ForecastResponse;
  districts: DistrictGeoJSONFeature[];
};

export function OverviewSection({ initialForecast, districts }: OverviewSectionProps) {
  const { horizon, districtId, forecast, setForecast, setHorizon, setLoading, isLoading } = useForecastStore();
  const setBaseline = useScenarioStore((state) => state.setBaseline);
  const resetScenario = useScenarioStore((state) => state.setScenarioResult);

  useEffect(() => {
    setForecast(initialForecast);
    setBaseline(initialForecast);
    resetScenario(null);
  }, [initialForecast, resetScenario, setBaseline, setForecast]);

  const handleHorizonChange = useCallback(
    async (value: number) => {
      setHorizon(value);
      setLoading(true);
      try {
        const response = await fetchForecast(districtId, value);
        setForecast(response);
        setBaseline(response);
        resetScenario(null);
      } catch (error) {
        console.error('Failed to fetch forecast', error);
      } finally {
        setLoading(false);
      }
    },
    [districtId, setForecast, setHorizon, setLoading, resetScenario, setBaseline],
  );

  const activeForecast = forecast ?? initialForecast;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">72-hour Forecast</h2>
            <p className="text-xs text-slate-500">Model {activeForecast.model_version} • Issued {formatTimestamp(activeForecast.issued_at)}</p>
          </div>
          <fieldset className="flex items-center gap-2" aria-label="Select forecast horizon">
            {HORIZON_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => handleHorizonChange(option)}
                disabled={isLoading && horizon === option}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  horizon === option
                    ? 'border-sky-500 bg-sky-50 text-sky-700'
                    : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                } ${isLoading && horizon === option ? 'opacity-60' : ''}`}
              >
                {option}h
              </button>
            ))}
          </fieldset>
        </div>
        <div className="min-h-[360px]">
          <ForecastBands data={activeForecast.points} issuedAt={activeForecast.issued_at} modelVersion={activeForecast.model_version} horizonHours={activeForecast.horizon} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="text-base font-semibold text-slate-900">District Heatmap</h3>
          <p className="text-xs text-slate-500">Hover a district to inspect load and forecast deltas.</p>
          <div className="mt-4">
            <LoadHeatmap features={districts} />
          </div>
        </div>
        <ScenarioPanel forecast={activeForecast} />
      </div>
    </section>
  );
}

export default OverviewSection;
