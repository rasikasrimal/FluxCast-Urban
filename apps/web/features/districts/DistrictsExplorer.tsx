'use client';

import { useMemo } from 'react';
import LoadHeatmap from '@/components/charts/LoadHeatmap';
import { formatPercent, formatTWh } from '@/lib/formats';
import { useDistrictData } from '@/stores/district-data';

export default function DistrictsExplorer() {
  const { features, isLoading, error, refresh } = useDistrictData();

  const sorted = useMemo(() => {
    if (features.length === 0) return [];
    const total = features.reduce((sum, feature) => sum + feature.properties.energy_twh, 0);
    return [...features]
      .sort((a, b) => b.properties.energy_twh - a.properties.energy_twh)
      .map((feature) => ({
        iso: feature.properties.shapeISO,
        name: feature.properties.shapeName,
        value: feature.properties.energy_twh,
        share: total === 0 ? 0 : (feature.properties.energy_twh / total) * 100,
      }));
  }, [features]);

  if (error) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-700">
        <div className="text-sm font-medium">Failed to load district data: {error}</div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex w-fit items-center justify-center rounded-full border border-rose-600 px-4 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">District choropleth</h2>
            <p className="text-xs text-slate-500">Interactive map of Sri Lanka districts with synthetic load estimates.</p>
          </div>
          {isLoading ? <span className="text-xs text-slate-500">Loading GeoJSON…</span> : null}
        </div>
        <div className="mt-4">
          <LoadHeatmap features={features} />
        </div>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">District ranking</h2>
        <p className="text-xs text-slate-500">Ordered by estimated annual energy consumption.</p>
        <div className="mt-4 max-h-[420px] overflow-y-auto">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="w-2/6 pb-2">District</th>
                <th className="w-1/6 pb-2 text-right">ISO</th>
                <th className="w-1/3 pb-2 text-right">Energy</th>
                <th className="w-1/6 pb-2 text-right">Share</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr key={row.iso} className="border-t border-slate-200">
                  <td className="py-2 pr-2 text-slate-700">{row.name}</td>
                  <td className="py-2 text-right tabular-nums text-slate-500">{row.iso}</td>
                  <td className="py-2 text-right tabular-nums text-slate-900">{formatTWh(row.value)}</td>
                  <td className="py-2 text-right tabular-nums text-slate-600">{formatPercent(row.share)}</td>
                </tr>
              ))}
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    {isLoading ? 'Loading districts…' : 'No district data available.'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
