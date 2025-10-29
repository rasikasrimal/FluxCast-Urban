import { fetchForecast } from './forecast';
import { EnergySnapshot, ForecastResponse } from './types';

function safeMean(points: ForecastResponse['points'], index: number, fallback: number) {
  return Number(points[index]?.mean ?? fallback);
}

export async function getEnergySnapshot(districtId = 12, horizon = 72): Promise<EnergySnapshot> {
  const forecast = await fetchForecast(districtId, horizon);
  const points = forecast.points;
  const current = Math.round(points[0]?.mean ?? 0);
  const prev = Math.round(points[1]?.mean ?? current);
  const deltaPct = prev === 0 ? 0 : ((current - prev) / prev) * 100;
  const window = points.slice(0, 25);
  const peak24hMW = Math.round(Math.max(...window.map((point) => point.mean)));
  const min24hMW = Math.round(Math.min(...window.map((point) => point.mean)));

  return {
    asOf: forecast.issued_at,
    currentMW: current,
    deltaPct,
    peak24hMW,
    min24hMW,
    forecast: {
      next1hMW: Math.round(safeMean(points, 1, current)),
      next3hMW: Math.round(safeMean(points, 3, current)),
      next24hMW: Math.round(safeMean(points, 24, current)),
    },
  };
}
