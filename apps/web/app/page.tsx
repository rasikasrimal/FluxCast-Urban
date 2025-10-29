import EnergyDemandCards from '@/components/cards/EnergyDemandCards';
import AppShell from '@/components/layout/AppShell';
import OverviewSection from '@/features/overview/OverviewSection';
import { fetchForecast } from '@/lib/forecast';
import type { DistrictGeoJSONFeature, ForecastResponse } from '@/lib/types';

function createSquare([lng, lat]: [number, number], half: number): number[][] {
  return [
    [lng - half, lat - half],
    [lng - half, lat + half],
    [lng + half, lat + half],
    [lng + half, lat - half],
    [lng - half, lat - half],
  ];
}

function buildDistrictFeatures(forecast: ForecastResponse): DistrictGeoJSONFeature[] {
  const base = forecast.points[0]?.mean ?? 400;
  const next = forecast.points[1]?.mean ?? base;
  const districts = [
    { id: 1, name: 'Midtown Core', center: [-73.9857, 40.758], offset: 38 },
    { id: 2, name: 'Harbor South', center: [-74.01, 40.7], offset: -24 },
    { id: 3, name: 'Queens Ridge', center: [-73.85, 40.73], offset: 12 },
    { id: 4, name: 'Brooklyn Loop', center: [-73.94, 40.68], offset: -8 },
  ];

  return districts.map((district) => {
    const load = base + district.offset;
    const nextHour = next + district.offset * 0.8;
    const errorPct = Number(((district.offset / base) * 100).toFixed(1));
    return {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [createSquare(district.center as [number, number], 0.025)],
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
  const forecast = await fetchForecast(12, 72);
  const districts = buildDistrictFeatures(forecast);

  return (
    <AppShell>
      <EnergyDemandCards />
      <OverviewSection initialForecast={forecast} districts={districts} />
    </AppShell>
  );
}
