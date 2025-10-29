import { fetchForecast, type ForecastResponse } from './forecast';

export type EnergyForecast = {
  next1hMW: number;
  next3hMW: number;
  next24hMW: number;
};

export type EnergySnapshot = {
  asOf: string; // ISO timestamp
  currentMW: number;
  deltaPct: number; // vs previous hour
  peak24hMW: number;
  min24hMW: number;
  region?: string;
  forecast: EnergyForecast;
};

export async function getEnergySnapshot(region: string = 'Metro Core'): Promise<EnergySnapshot> {
  // Fetch via shared forecast client (uses upstream if configured, or local stub)
  const data: ForecastResponse = await fetchForecast('metro-core', 24);

  const points = data.points;
  const nowPt = points[0];
  const prevPt = points[1] ? points[1] : undefined; // stub returns t0..tN; fallback-safe

  const current = Math.round(nowPt?.mean ?? 0);
  const prev = Math.round(prevPt?.mean ?? current);
  const deltaPct = prev ? ((current - prev) / prev) * 100 : 0;

  const first24 = points.slice(1, 25); // next 24h
  const peak24hMW = Math.max(...first24.map((p) => p.mean));
  const min24hMW = Math.min(...first24.map((p) => p.mean));

  const next1hMW = Math.round(points[1]?.mean ?? current);
  const next3hMW = Math.round(points[3]?.mean ?? next1hMW);
  const next24hMW = Math.round(points[24]?.mean ?? next3hMW);

  return {
    asOf: data.issued_at,
    currentMW: current,
    deltaPct,
    peak24hMW,
    min24hMW,
    region,
    forecast: { next1hMW, next3hMW, next24hMW },
  };
}
