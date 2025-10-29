import EnergyDemandCards from '@/components/cards/EnergyDemandCards';
import AppShell from '@/components/layout/AppShell';
import OverviewSection from '@/features/overview/OverviewSection';
import { getCapacity, getDemand, getGeneration } from '@/lib/ember';
import type {
  DistrictGeoJSONFeature,
  EmberCapacityPoint,
  EmberDemandPoint,
  EmberGenerationPoint,
} from '@/lib/types';

function createSquare([lng, lat]: [number, number], half: number): number[][] {
  return [
    [lng - half, lat - half],
    [lng - half, lat + half],
    [lng + half, lat + half],
    [lng + half, lat - half],
    [lng - half, lat - half],
  ];
}

function monthHours(isoMonth: string): number {
  const [yearStr, monthStr] = isoMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (Number.isNaN(year) || Number.isNaN(month)) {
    return 720;
  }
  const days = new Date(year, month, 0).getDate();
  return days * 24;
}

function toAverageMw(point: EmberDemandPoint | undefined): number {
  if (!point) return 0;
  const hours = monthHours(point.date);
  return (point.demand_twh * 1_000_000) / hours;
}

function computeYoY(demand: EmberDemandPoint[]): number {
  if (demand.length < 13) return 0;
  const latest = demand[demand.length - 1];
  const previous = demand[demand.length - 13];
  if (!previous || previous.demand_twh === 0) return 0;
  const delta = latest.demand_twh - previous.demand_twh;
  return (delta / previous.demand_twh) * 100;
}

function buildDistrictFeatures(demand: EmberDemandPoint[]): DistrictGeoJSONFeature[] {
  const baseLoad = toAverageMw(demand.at(-1));
  const yoy = computeYoY(demand);
  const districts = [
    { id: 1, name: 'Colombo Metro', center: [79.8612, 6.9271], offset: 42 },
    { id: 2, name: 'Galle Coast', center: [80.215, 6.0535], offset: -18 },
    { id: 3, name: 'Kandy Highlands', center: [80.6394, 7.2906], offset: 26 },
    { id: 4, name: 'Jaffna North', center: [80.0074, 9.6615], offset: -9 },
  ];

  return districts.map((district) => {
    const load = baseLoad + district.offset;
    const nextHour = load * (1 + yoy / 100);
    const errorPct = Number((yoy + (district.offset / Math.max(baseLoad, 1)) * 10).toFixed(1));
    return {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [createSquare(district.center as [number, number], 0.25)],
      },
      properties: {
        id: district.id,
        name: district.name,
        load_mw: Number(load.toFixed(1)),
        next_hour_mw: Number(nextHour.toFixed(1)),
        error_pct: errorPct,
      },
    } satisfies DistrictGeoJSONFeature;
  });
}

export default async function OverviewPage() {
  const [demand, generation, capacity] = await Promise.all([
    getDemand(),
    getGeneration({ is_aggregate_series: 'false' }),
    getCapacity(),
  ]);

  const demandSeries: EmberDemandPoint[] = demand.thin ?? [];
  const generationSeries: EmberGenerationPoint[] = generation.thin ?? [];
  const capacitySeries: EmberCapacityPoint[] = capacity.thin ?? [];
  const districts = buildDistrictFeatures(demandSeries);

  return (
    <AppShell>
      <EnergyDemandCards demand={demandSeries} generation={generationSeries} capacity={capacitySeries} />
      <OverviewSection demand={demandSeries} demandRange={demand.range} districts={districts} />
    </AppShell>
  );
}
