'use client';

import { useMemo } from 'react';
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
    const maxDenominator = max > 0 ? max : 1;

    return {
      sorted,
      maxDenominator,
    };
  }, [features]);

  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-[#0A0A0A] px-5 py-6 text-white shadow-[0_0_20px_rgba(59,130,246,0.08)]">
      <header className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Top 5 Districts</h2>
          <p className="text-xs text-gray-400">
            Ranked by estimated demand. Hover to reveal precise TWh and share of the national total.
          </p>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-gray-300">
          Leaderboard
        </span>
      </header>

      <ol className="flex flex-col gap-3">
        {data.sorted.map((feature, index) => {
          const value = feature.properties.energy_twh;
          const width = `${(value / data.maxDenominator) * 100}%`;
          const share = totalEnergy > 0 ? formatPercent((value / totalEnergy) * 100) : 'N/A';

          return (
            <li key={feature.properties.shapeISO} className="group">
              <div className="flex items-center justify-between text-xs font-medium uppercase tracking-[0.18em] text-gray-400">
                <span>
                  #{index + 1}{' '}
                  <span className="text-white transition-colors duration-300 group-hover:text-[#38BDF8]">
                    {feature.properties.shapeName}
                  </span>
                </span>
                <span className="tabular-nums text-gray-500">{share}</span>
              </div>
              <div className="mt-2 h-12 w-full overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition-all duration-300 group-hover:border-[#38BDF8]/50 group-hover:bg-[#38BDF8]/10">
                <div
                  className="flex h-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#38BDF8] via-[#3B82F6] to-[#0EA5E9] px-4 text-sm font-semibold text-white shadow-[0_0_15px_rgba(56,189,248,0.35)]"
                  style={{ width }}
                >
                  <span className="truncate text-white">{formatTWh(value)}</span>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-white/70">{feature.properties.shapeISO}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
