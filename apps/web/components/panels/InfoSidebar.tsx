'use client';

import { useMemo } from 'react';
import { scaleLinear } from 'd3-scale';
import { formatPercent, formatTWh } from '@/lib/formats';
import type { DistrictEnergyFeature } from '@/lib/types';
import { selectFeatures, useDistrictStore } from '@/stores/useDistrictStore';

type InfoSidebarProps = {
  totalEnergy: number;
  meanEnergy: number;
  selected?: DistrictEnergyFeature;
};

type SparklinePoint = {
  label: string;
  value: number;
};

function hashString(input: string): number {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }
  return hash;
}

function seededRandom(seed: string): number {
  const base = hashString(seed);
  const x = Math.sin(base) * 10000;
  return x - Math.floor(x);
}

function buildSparkline(seed: string, baseline: number): SparklinePoint[] {
  return Array.from({ length: 12 }, (_, index) => {
    const variance = seededRandom(`${seed}-${index}`);
    const factor = 0.85 + variance * 0.3;
    const value = Number((baseline * factor).toFixed(2));
    return {
      label: `M${index + 1}`,
      value,
    };
  });
}

function Sparkline({ points }: { points: SparklinePoint[] }) {
  if (!points.length) {
    return null;
  }

  const width = 220;
  const height = 80;
  const padding = 8;
  const xScale = scaleLinear().domain([0, points.length - 1]).range([padding, width - padding]);
  const values = points.map((point) => point.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const domainMin = minValue === maxValue ? minValue - 0.01 : minValue;
  const domainMax = minValue === maxValue ? maxValue + 0.01 : maxValue;
  const yScale = scaleLinear()
    .domain([domainMin, domainMax])
    .range([height - padding, padding]);

  const coordinates = points.map((point, index) => ({
    x: xScale(index),
    y: yScale(point.value),
  }));

  const path = coordinates
    .map((coordinate, index) => `${index === 0 ? 'M' : 'L'}${coordinate.x.toFixed(2)},${coordinate.y.toFixed(2)}`)
    .join(' ');

  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];
  const area = `${path} L${last.x.toFixed(2)},${(height - padding).toFixed(2)} L${first.x.toFixed(2)},${(height - padding).toFixed(2)} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full">
      <defs>
        <linearGradient id="spark-gradient" x1="0%" x2="0%" y1="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(14, 165, 233, 0.45)" />
          <stop offset="100%" stopColor="rgba(14, 165, 233, 0.02)" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#spark-gradient)" />
      <path d={path} fill="none" stroke="rgb(14,165,233)" strokeWidth={2} strokeLinecap="round" />
      {coordinates.map((coordinate, index) => {
        return (
          <circle
            key={`${points[index]?.label}-${index}`}
            cx={coordinate.x}
            cy={coordinate.y}
            r={2.5}
            fill="white"
            stroke="rgb(14,165,233)"
            strokeWidth={1}
          />
        );
      })}
    </svg>
  );
}

export default function InfoSidebar({ totalEnergy, meanEnergy, selected }: InfoSidebarProps) {
  const features = useDistrictStore(selectFeatures);

  const summary = useMemo(() => {
    if (!selected || !features.length || !totalEnergy) {
      return null;
    }
    const rankSorted = [...features].sort((a, b) => b.properties.energy_twh - a.properties.energy_twh);
    const rank = rankSorted.findIndex((feature) => feature.properties.shapeISO === selected.properties.shapeISO) + 1;
    const share = (selected.properties.energy_twh / totalEnergy) * 100;
    const comparePercent = meanEnergy > 0 ? ((selected.properties.energy_twh - meanEnergy) / meanEnergy) * 100 : 0;
    const trend = buildSparkline(selected.properties.shapeISO ?? selected.properties.shapeName, selected.properties.energy_twh);
    const first = trend.at(0)?.value ?? selected.properties.energy_twh;
    const last = trend.at(-1)?.value ?? selected.properties.energy_twh;
    const delta = last - first;
    return {
      rank,
      share,
      comparePercent,
      trend,
      delta,
      last,
    };
  }, [features, meanEnergy, selected, totalEnergy]);

  return (
    <aside className="flex h-full flex-col gap-4 rounded-3xl border border-muted bg-gradient-to-b from-white/90 via-white/60 to-white/90 p-6 shadow-sm transition-colors duration-300 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900/80 dark:to-slate-900">
      {!selected ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-sm text-slate-500 dark:text-slate-400">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Select a district
          </span>
          <p className="max-w-[16rem] text-xs">Click a district on the map to reveal detailed metrics, rank, and a recent demand trend.</p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-5">
          <header className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                {selected.properties.shapeISO}
              </span>
              {summary ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Rank #{summary.rank}
                </span>
              ) : null}
            </div>
            <h3 className="text-xl font-semibold text-slate-900 transition-colors duration-300 dark:text-slate-50">
              {selected.properties.shapeName}
            </h3>
            <p className="text-xs text-slate-500 transition-colors duration-300 dark:text-slate-400">
              Synthetic electricity demand from GeoBoundaries ADM2 dataset.
            </p>
          </header>

          <div className="flex flex-col gap-3 rounded-2xl border border-muted/70 bg-white/70 p-4 text-sm transition-colors duration-300 dark:border-slate-700/80 dark:bg-slate-900/60">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Energy</span>
              <span className="text-lg font-semibold text-slate-900 dark:text-slate-50">{formatTWh(selected.properties.energy_twh)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Share of total</span>
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{summary ? formatPercent(summary.share) : '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Latest point</span>
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{summary ? formatTWh(summary.last) : '—'}</span>
            </div>
            {summary ? (
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-sky-700 transition-colors duration-300 dark:bg-sky-500/10 dark:text-sky-200">
                  Compare to Avg: {formatPercent(summary.comparePercent)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-700 transition-colors duration-300 dark:bg-emerald-500/10 dark:text-emerald-300">
                  Δ Trend: {summary.delta >= 0 ? '+' : ''}{summary.delta.toFixed(2)} TWh
                </span>
              </div>
            ) : null}
          </div>

          {summary ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Recent sparkline</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">12-month synthetic trend</span>
              </div>
              <Sparkline points={summary.trend} />
            </div>
          ) : null}
        </div>
      )}
    </aside>
  );
}

