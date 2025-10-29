'use client';

import { useMemo } from 'react';
import { scaleLinear } from 'd3-scale';
import { formatPercent, formatTWh } from '@/lib/formats';
import type { DistrictEnergyFeature } from '@/lib/types';

type TopDistrictBarProps = {
  features: DistrictEnergyFeature[];
  totalEnergy: number;
};

export default function TopDistrictBar({ features, totalEnergy }: TopDistrictBarProps) {
  const data = useMemo(() => {
    const sorted = [...features].sort((a, b) => b.properties.energy_twh - a.properties.energy_twh).slice(0, 5);
    const max = sorted.length ? sorted[0].properties.energy_twh : 0;
    return {
      sorted,
      scale: scaleLinear().domain([0, max || 1]).range([0, 100]),
    };
  }, [features]);

  return (
    <section className="flex h-full flex-col gap-4 rounded-3xl border border-muted bg-white/80 px-5 py-6 shadow-sm transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900">
      <header className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 transition-colors duration-300 dark:text-slate-100">Top 5 Districts</h2>
          <p className="text-xs text-slate-500 transition-colors duration-300 dark:text-slate-400">
            Ranked by estimated demand. Hover to reveal precise TWh and share of the national total.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          Leaderboard
        </span>
      </header>

      <ol className="flex flex-col gap-3">
        {data.sorted.map((feature, index) => {
          const value = feature.properties.energy_twh;
          const width = `${data.scale(value)}%`;
          const share = totalEnergy > 0 ? formatPercent((value / totalEnergy) * 100) : '—';
          return (
            <li key={feature.properties.shapeISO} className="group">
              <div className="flex items-center justify-between text-xs font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                <span>
                  #{index + 1}{' '}
                  <span className="text-slate-700 transition-colors duration-300 dark:text-slate-200">
                    {feature.properties.shapeName}
                  </span>
                </span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">{share}</span>
              </div>
              <div className="mt-2 h-12 w-full overflow-hidden rounded-2xl border border-transparent bg-slate-100 transition-all duration-300 group-hover:border-sky-300 group-hover:bg-sky-50 dark:bg-slate-800/80 dark:group-hover:border-sky-500/60 dark:group-hover:bg-slate-800">
                <div
                  className="flex h-full items-center justify-between rounded-2xl bg-gradient-to-r from-sky-500/80 via-sky-500 to-sky-600 px-4 text-sm font-semibold text-white shadow-sm"
                  style={{ width }}
                >
                  <span className="truncate">{formatTWh(value)}</span>
                  <span className="text-[11px] uppercase tracking-[0.16em] opacity-85">{feature.properties.shapeISO}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

