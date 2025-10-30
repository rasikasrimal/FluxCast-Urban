'use client';

import { useCallback, useEffect, useMemo } from 'react';
import DistrictMap from '@/components/maps/DistrictMap';
import InfoSidebar from '@/components/panels/InfoSidebar';
import TopDistrictBar from '@/components/charts/TopDistrictBar';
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

function SummaryCard({ label, helper, value }: SummaryMetric) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0A0A0A] p-5 text-white shadow-[0_0_15px_rgba(255,255,255,0.05)] transition-transform duration-300 hover:border-white/20 hover:shadow-[0_0_20px_rgba(59,189,248,0.15)]">
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-[0.18em] text-gray-400">{label}</span>
        <span className="text-2xl font-semibold tabular-nums text-[#6FDA44] transition-colors duration-300 group-hover:text-[#38BDF8]">
          {value}
        </span>
        <span className="text-xs text-gray-500">{helper}</span>
      </div>
      <div className="pointer-events-none absolute inset-0 rounded-2xl transition duration-300 group-hover:ring-1 group-hover:ring-[#38BDF8]/40" />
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
      helper: top ? top.properties.shapeName : 'N/A',
      value: top ? formatPercent(share) : 'N/A',
    },
    {
      label: 'LOWEST DISTRICT',
      helper: bottom ? bottom.properties.shapeName : 'N/A',
      value: bottom ? formatTWh(bottom.properties.energy_twh) : 'N/A',
    },
  ];

  return { total, mean, top, bottom, metrics };
}

export default function OverviewSection({ initialFeatures }: OverviewSectionProps) {
  const setFeatures = useDistrictStore((state) => state.setFeatures);
  const features = useDistrictStore(selectFeatures);
  const selected = useDistrictStore(selectSelectedFeature);

  const openEarthEngine = useCallback(() => {
    window.open('/earth', '_blank', 'noopener,noreferrer');
  }, []);

  useEffect(() => {
    setFeatures(initialFeatures);
  }, [initialFeatures, setFeatures]);

  const { total, mean, metrics } = useMemo(() => computeSummary(features), [features]);

  return (
    <section className="flex flex-col gap-8 text-white">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-gray-400">Sri Lanka</p>
        <h1 className="text-3xl font-semibold text-white">
          District Energy Intelligence Panel
        </h1>
        <p className="max-w-2xl text-sm text-gray-400">
          Explore district-level synthetic electricity demand, compare leaders, and track how local performance stacks against
          national benchmarks.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openEarthEngine}
            className={[
              'inline-flex items-center justify-center rounded-full border border-white/10 bg-[#38BDF8]/10 px-4 py-2 text-sm font-semibold text-white transition',
              'hover:border-[#38BDF8]/60 hover:bg-[#38BDF8]/20',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]',
            ].join(' ')}
          >
            Open in Google Earth
          </button>
          <span className="text-xs text-gray-500">
            Launches an Earth Engine workspace in a new tab with rich layer controls and exports.
          </span>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <SummaryCard key={metric.label} {...metric} />
        ))}
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-col rounded-3xl border border-white/10 bg-[#0A0A0A] shadow-[0_0_15px_rgba(255,255,255,0.05)]">
          <div className="relative bg-transparent">
            <div className="w-full aspect-[16/9] md:aspect-[18/10] bg-transparent">
              <DistrictMap totalEnergy={total} />
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <InfoSidebar totalEnergy={total} meanEnergy={mean} selected={selected} />
          <TopDistrictBar features={features} totalEnergy={total} />
        </div>
      </div>
    </section>
  );
}

