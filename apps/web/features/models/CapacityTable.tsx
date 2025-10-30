'use client';

import { useMemo } from 'react';
import { formatPercent, formatTWh } from '@/lib/formats';
import { useDistrictData } from '@/stores/district-data';
import { LinearMicroBar } from '@/components/ui/micro-bar';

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
    { range: `0 â€“ ${step.toFixed(1)}`, min: 0, max: step },
    { range: `${step.toFixed(1)} â€“ ${(step * 2).toFixed(1)}`, min: step, max: step * 2 },
    { range: `${(step * 2).toFixed(1)} â€“ ${(step * 3).toFixed(1)}`, min: step * 2, max: step * 3 },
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

  const topFive = useMemo(
    () =>
      [...features]
        .sort((a, b) => b.properties.energy_twh - a.properties.energy_twh)
        .slice(0, 5),
    [features],
  );

  const topFiveRanks = useMemo(() => {
    const map = new Map<string, number>();
    topFive.forEach((district, index) => {
      map.set(district.properties.shapeISO, index + 1);
    });
    return map;
  }, [topFive]);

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
      <section className="rounded-lg fc-surface p-6 text-sm text-white">
        Loading district demand distribution...
      </section>
    );
  }

  if (!rows || features.length === 0) {
    return (
      <section className="rounded-lg fc-surface p-6 text-sm text-white">
        No district data available.
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6 rounded-lg fc-surface p-6 text-white">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-white">District demand distribution</h2>
        <p className="text-xs text-white">Aggregated statistics computed from GeoBoundaries ADM2 shapes with synthetic energy values.</p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-black/40 p-4">
          <div className="text-xs font-medium uppercase tracking-wide text-white">Total</div>
          <div className="text-2xl font-semibold text-white">{formatTWh(rows.total)}</div>
        </div>
        <div className="rounded-2xl bg-black/40 p-4">
          <div className="text-xs font-medium uppercase tracking-wide text-white">Mean</div>
          <div className="text-2xl font-semibold text-white">{formatTWh(rows.mean)}</div>
        </div>
        <div className="rounded-2xl bg-black/40 p-4">
          <div className="text-xs font-medium uppercase tracking-wide text-white">Median</div>
          <div className="text-2xl font-semibold text-white">{formatTWh(rows.median)}</div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-white">
              <th className="w-1/3 pb-2">Range (TWh)</th>
              <th className="w-1/3 pb-2 text-right">Districts</th>
              <th className="w-1/3 pb-2 text-right">Share</th>
            </tr>
          </thead>
          <tbody>
            {rows.buckets.map((bucket) => (
              <tr key={bucket.range} className="border-t fc-divider">
                <td className="py-2 text-white">{bucket.range}</td>
                <td className="py-2 text-right tabular-nums text-white">{bucket.districts}</td>
                <td className="py-2 text-right tabular-nums text-white">{formatPercent(bucket.share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-white">
              <th className="w-2/5 pb-2">Top districts</th>
              <th className="w-1/5 pb-2 text-right">ISO</th>
              <th className="w-1/5 pb-2 text-right">Energy</th>
              <th className="w-1/5 pb-2 text-right">Share</th>
            </tr>
          </thead>
          <tbody>
            {topFive.map((district) => {
              const energy = district.properties.energy_twh;
              const share = rows.total === 0 ? 0 : (energy / rows.total) * 100;
              const rank = topFiveRanks.get(district.properties.shapeISO) ?? 0;
              const energyPercent = rows.total === 0 ? 0 : (energy / rows.total) * 100;
              const energyTooltip = `${district.properties.shapeName}: ${formatTWh(energy)} (Rank ${rank} of ${topFive.length}) — ${energyPercent.toFixed(1)}% of national total ${formatTWh(rows.total)}.`;
              const shareTooltip = `${district.properties.shapeName}: ${formatPercent(share)} share (Rank ${rank} of ${topFive.length}) — based on national total ${formatTWh(rows.total)}.`;
              const energyAriaLabel = `${district.properties.shapeName} energy ${formatTWh(energy)}, rank ${rank} of ${topFive.length}, representing ${energyPercent.toFixed(1)} percent of the national total.`;
              const shareAriaLabel = `${district.properties.shapeName} share ${formatPercent(share)}, rank ${rank} of ${topFive.length}, relative to the national total.`;

              return (
                <tr key={district.properties.shapeISO} className="border-t fc-divider">
                  <td className="py-2 pr-2 text-white">{district.properties.shapeName}</td>
                  <td className="py-2 text-right tabular-nums text-white">{district.properties.shapeISO}</td>
                  <td className="py-2 text-right tabular-nums text-white">
                    <div className="flex w-full flex-col items-end gap-1">
                      <span>{formatTWh(energy)}</span>
                      <LinearMicroBar
                        className="mt-0.5"
                        percent={energyPercent}
                        ariaLabel={energyAriaLabel}
                        tooltip={energyTooltip}
                        marker={
                          <span className="rounded-full bg-black/80 px-1.5 text-[9px] font-semibold uppercase tracking-wide text-white">
                            {district.properties.shapeISO}
                          </span>
                        }
                      />
                    </div>
                  </td>
                  <td className="py-2 text-right tabular-nums text-white">
                    <div className="flex w-full flex-col items-end gap-1">
                      <span>{formatPercent(share)}</span>
                      <LinearMicroBar
                        className="mt-0.5"
                        percent={share}
                        ariaLabel={shareAriaLabel}
                        tooltip={shareTooltip}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}






