'use client';

import { useMemo } from 'react';
import { formatPercent, formatTWh } from '@/lib/formats';
import { useDistrictData } from '@/stores/district-data';

type Bucket = {
  range: string;
  districts: number;
  share: number;
};

function buildBuckets(values: number[]): Bucket[] {
  if (values.length === 0) return [];
  const max = Math.max(...values);
  const step = Math.max(max / 4, 1);
  const buckets = [
    { range: `0 – ${step.toFixed(1)}`, min: 0, max: step },
    { range: `${step.toFixed(1)} – ${(step * 2).toFixed(1)}`, min: step, max: step * 2 },
    { range: `${(step * 2).toFixed(1)} – ${(step * 3).toFixed(1)}`, min: step * 2, max: step * 3 },
    { range: `>${(step * 3).toFixed(1)}`, min: step * 3, max: Infinity },
  ];
  return buckets.map((bucket) => {
    const count = values.filter((value) => value >= bucket.min && value < bucket.max).length;
    const share = (count / values.length) * 100;
    return { range: bucket.range, districts: count, share } satisfies Bucket;
  });
}

export default function CapacityTable() {
  const { features, isLoading, error, refresh } = useDistrictData();

  const rows = useMemo(() => {
    if (features.length === 0) return [];
    const values = features.map((feature) => feature.properties.energy_twh);
    const total = values.reduce((sum, value) => sum + value, 0);
    const mean = total / values.length;
    const median = values.slice().sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
    const buckets = buildBuckets(values);
    return { values, total, mean, median, buckets };
  }, [features]);

  if (error) {
    return (
      <section className="flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50 p-6 text-rose-700">
        <div className="text-sm font-medium">Failed to load GeoBoundaries data: {error}</div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex w-fit items-center justify-center rounded-full border border-rose-600 px-4 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          Retry
        </button>
      </section>
    );
  }

  if (isLoading && features.length === 0) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
        Loading district demand distribution…
      </section>
    );
  }

  if (!rows || features.length === 0) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
        No district data available.
      </section>
    );
  }

  const topFive = [...features]
    .sort((a, b) => b.properties.energy_twh - a.properties.energy_twh)
    .slice(0, 5);

  return (
    <section className="flex flex-col gap-6 rounded-lg border border-slate-200 bg-white p-6">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-900">District demand distribution</h2>
        <p className="text-xs text-slate-500">Aggregated statistics computed from GeoBoundaries ADM2 shapes with synthetic energy values.</p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Total</div>
          <div className="text-2xl font-semibold text-slate-900">{formatTWh(rows.total)}</div>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Mean</div>
          <div className="text-2xl font-semibold text-slate-900">{formatTWh(rows.mean)}</div>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Median</div>
          <div className="text-2xl font-semibold text-slate-900">{formatTWh(rows.median)}</div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="w-1/3 pb-2">Range (TWh)</th>
              <th className="w-1/3 pb-2 text-right">Districts</th>
              <th className="w-1/3 pb-2 text-right">Share</th>
            </tr>
          </thead>
          <tbody>
            {rows.buckets.map((bucket) => (
              <tr key={bucket.range} className="border-t border-slate-200">
                <td className="py-2 text-slate-700">{bucket.range}</td>
                <td className="py-2 text-right tabular-nums text-slate-600">{bucket.districts}</td>
                <td className="py-2 text-right tabular-nums text-slate-600">{formatPercent(bucket.share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="w-2/5 pb-2">Top districts</th>
              <th className="w-1/5 pb-2 text-right">ISO</th>
              <th className="w-1/5 pb-2 text-right">Energy</th>
              <th className="w-1/5 pb-2 text-right">Share</th>
            </tr>
          </thead>
          <tbody>
            {topFive.map((district) => {
              const share = rows.total === 0 ? 0 : (district.properties.energy_twh / rows.total) * 100;
              return (
                <tr key={district.properties.shapeISO} className="border-t border-slate-200">
                  <td className="py-2 pr-2 text-slate-700">{district.properties.shapeName}</td>
                  <td className="py-2 text-right tabular-nums text-slate-500">{district.properties.shapeISO}</td>
                  <td className="py-2 text-right tabular-nums text-slate-900">{formatTWh(district.properties.energy_twh)}</td>
                  <td className="py-2 text-right tabular-nums text-slate-600">{formatPercent(share)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
