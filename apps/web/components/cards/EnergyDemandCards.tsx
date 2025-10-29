import { formatDelta, formatGWh, formatMonthLabel, formatPercent } from '@/lib/formats';
import type {
  EmberDemandPoint,
  EmberGenerationPoint,
  EmberCapacityPoint,
} from '@/lib/types';

type EnergyDemandCardsProps = {
  demand: EmberDemandPoint[];
  generation: EmberGenerationPoint[];
  capacity: EmberCapacityPoint[];
};

function StatCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: React.ReactNode;
  helper?: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <span className="text-2xl font-semibold tabular-nums text-slate-900">{value}</span>
      {helper ? <span className="text-xs text-slate-500">{helper}</span> : null}
    </div>
  );
}

function computeCityLoad(demand: EmberDemandPoint[]): { value: number; month: string } | null {
  if (!demand.length) return null;
  const latest = demand[demand.length - 1];
  const gwh = latest.demand_twh * 1000;
  return { value: gwh, month: latest.date };
}

function computeVariance(demand: EmberDemandPoint[]): number | null {
  const last12 = demand.slice(-12);
  if (last12.length === 0) return null;
  const values = last12.map((point) => point.demand_twh);
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (mean === 0) return 0;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  return (stdDev / mean) * 100;
}

function computeFuelsInGrowth(generation: EmberGenerationPoint[]): number {
  const groups = new Map<string, EmberGenerationPoint[]>();
  generation.forEach((point) => {
    groups.set(point.series, [...(groups.get(point.series) ?? []), point]);
  });

  let growthCount = 0;
  groups.forEach((seriesPoints) => {
    const sorted = [...seriesPoints].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    if (sorted.length < 13) return;
    const latest = sorted[sorted.length - 1];
    const comparisonDate = sorted[sorted.length - 13];
    if (latest.generation_twh > comparisonDate.generation_twh) {
      growthCount += 1;
    }
  });

  return growthCount;
}

function latestDate(...collections: Array<{ date: string }[]>): string | null {
  const allDates = collections.flat().map((item) => item.date);
  if (!allDates.length) return null;
  return allDates.reduce((max, current) => (current > max ? current : max));
}

export default function EnergyDemandCards({ demand, generation, capacity }: EnergyDemandCardsProps) {
  const cityLoad = computeCityLoad(demand);
  const variance = computeVariance(demand);
  const growth = computeFuelsInGrowth(generation);
  const latest = latestDate(demand, generation, capacity);

  return (
    <section aria-label="Energy demand overview" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-900">Metro Demand KPIs</h2>
        {latest ? <p className="text-xs text-slate-500">Updated {formatMonthLabel(latest)}</p> : null}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="City Load Now"
          value={cityLoad ? formatGWh(cityLoad.value) : '–'}
          helper={cityLoad ? `Month ${formatMonthLabel(cityLoad.month)}` : undefined}
        />
        <StatCard
          label="Last 12m demand variance"
          value={variance != null ? formatPercent(variance) : '–'}
          helper="Std dev / mean"
        />
        <StatCard
          label="Fuels in growth YoY"
          value={growth}
          helper="Generation series with positive YoY"
        />
        <StatCard
          label="Data currency"
          value={latest ? formatMonthLabel(latest) : '–'}
          helper="Latest reporting month"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {capacity.length > 0 ? (
          capacity.slice(-3).map((row) => (
            <StatCard
              key={`${row.series}-${row.date}`}
              label={`${row.series} capacity`}
              value={formatDelta(row.capacity_gw * 1000, { unit: 'MW', sign: false })}
              helper={`Month ${formatMonthLabel(row.date)}`}
            />
          ))
        ) : (
          <StatCard label="Installed capacity" value="–" helper="No capacity rows" />
        )}
      </div>
    </section>
  );
}
