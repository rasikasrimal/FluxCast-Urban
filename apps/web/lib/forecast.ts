import { getHistoryCarbonIntensityLK } from './electricitymaps';
import { boundBuilder } from './formats';
import { seedDistrictCoords, fetchWeather } from './weather';
import type { ForecastPoint, ForecastResponse } from './types';

const MIN_HORIZON = 1;
const MAX_HORIZON = 168;
const MODEL_VERSION = 'electricitymaps_v3';

function normalizeHorizon(horizon: number) {
  if (Number.isNaN(horizon)) return 24;
  return Math.min(MAX_HORIZON, Math.max(MIN_HORIZON, Math.round(horizon)));
}

function resolveDistrict(districtId: number) {
  return seedDistrictCoords[districtId] ?? seedDistrictCoords[0];
}

function toForecastPoint(mean: number, timestamp: string, bands?: { low?: number; high?: number }) {
  const roundedMean = Number(mean.toFixed(1));
  const { lo: fallback95Lo, hi: fallback95Hi } = boundBuilder(roundedMean, 0.1);
  const { lo: fallback80Lo, hi: fallback80Hi } = boundBuilder(roundedMean, 0.05);
  const lo95 = typeof bands?.low === 'number' ? Number(bands.low.toFixed(1)) : fallback95Lo;
  const hi95 = typeof bands?.high === 'number' ? Number(bands.high.toFixed(1)) : fallback95Hi;
  const lo80 = fallback80Lo;
  const hi80 = fallback80Hi;
  return { t: timestamp, mean: roundedMean, lo80, hi80, lo95, hi95 } satisfies ForecastPoint;
}

function buildStubForecast(districtId: number, horizon: number): ForecastResponse {
  const now = new Date();
  const points: ForecastPoint[] = [];
  const baseLoad = 420;
  const amplitude = 110;
  for (let i = 0; i < horizon; i += 1) {
    const timestamp = new Date(now.getTime() + i * 60 * 60 * 1000);
    const cycle = Math.sin(((2 * Math.PI) / 24) * (timestamp.getHours() + timestamp.getMinutes() / 60));
    const mean = baseLoad + amplitude * cycle + (Math.random() - 0.5) * 18;
    points.push(toForecastPoint(mean, timestamp.toISOString()));
  }

  return {
    district_id: districtId,
    issued_at: now.toISOString(),
    horizon,
    points,
    model_version: 'stub_brms_ar_v0.0.1',
  };
}

async function buildForecastFromElectricityMaps(districtId: number, horizon: number): Promise<ForecastResponse> {
  const normalizedHorizon = normalizeHorizon(horizon);
  const target = resolveDistrict(districtId);
  const now = new Date();
  const from = new Date(now.getTime() - (normalizedHorizon + 4) * 60 * 60 * 1000);

  const history = await getHistoryCarbonIntensityLK(from.toISOString(), now.toISOString());
  if (!history.length) {
    throw new Error('Electricity Maps history returned empty payload');
  }

  const sorted = history
    .filter((point) => typeof point.value === 'number')
    .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());

  let subset = sorted.slice(-normalizedHorizon);
  if (!subset.length) {
    subset = sorted;
  }

  while (subset.length < normalizedHorizon && subset.length > 0) {
    const last = subset[subset.length - 1];
    const nextTime = new Date(last.datetime);
    nextTime.setHours(nextTime.getHours() + 1);
    subset.push({ datetime: nextTime.toISOString(), value: last.value, low: last.low, high: last.high });
  }

  if (!subset.length) {
    throw new Error('Unable to compose forecast series from Electricity Maps history');
  }

  const points: ForecastPoint[] = subset.slice(-normalizedHorizon).map((entry) => toForecastPoint(entry.value, entry.datetime, { low: entry.low, high: entry.high }));

  // Fire and forget weather metadata for potential enrichment
  try {
    await fetchWeather(target.lat, target.lon);
  } catch (error) {
    console.warn('[forecast] weather metadata unavailable', error);
  }

  return {
    district_id: districtId,
    issued_at: subset[subset.length - 1]?.datetime ?? now.toISOString(),
    horizon: normalizedHorizon,
    points,
    model_version: MODEL_VERSION,
  };
}

async function fetchFromRService(districtId: number, horizon: number): Promise<ForecastResponse | null> {
  const base = process.env.R_API_BASE?.replace(/\/$/, '');
  if (!base) return null;
  try {
    const params = new URLSearchParams({ district_id: String(districtId), horizon: String(normalizeHorizon(horizon)) });
    const response = await fetch(`${base}/forecast?${params.toString()}`, { next: { revalidate: 15 } });
    if (!response.ok) {
      const message = await response.text();
      throw new Error(`R forecast error ${response.status}: ${message}`);
    }
    const payload = (await response.json()) as ForecastResponse;
    return payload;
  } catch (error) {
    console.error('[forecast] R service fallback failed', error);
    return null;
  }
}

export async function fetchForecast(districtId: number, horizon: number): Promise<ForecastResponse> {
  const normalizedHorizon = normalizeHorizon(horizon);
  try {
    return await buildForecastFromElectricityMaps(districtId, normalizedHorizon);
  } catch (error) {
    console.warn('[forecast] electricity maps fallback', error);
  }

  const rPayload = await fetchFromRService(districtId, normalizedHorizon);
  if (rPayload) {
    return rPayload;
  }

  return buildStubForecast(districtId, normalizedHorizon);
}

export { buildStubForecast };
