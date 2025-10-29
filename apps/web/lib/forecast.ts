import { ForecastPoint, ForecastResponse } from './types';

const MIN_HORIZON = 1;
const MAX_HORIZON = 168;

function normalizeHorizon(horizon: number) {
  if (Number.isNaN(horizon)) return 24;
  return Math.min(MAX_HORIZON, Math.max(MIN_HORIZON, Math.round(horizon)));
}

function buildStubForecast(districtId: number, horizon: number): ForecastResponse {
  const now = new Date();
  const points: ForecastPoint[] = [];
  const baseLoad = 420;
  const amplitude = 110;
  for (let i = 0; i <= horizon; i += 1) {
    const timestamp = new Date(now.getTime() + i * 60 * 60 * 1000);
    const cycle = Math.sin(((2 * Math.PI) / 24) * (timestamp.getHours() + timestamp.getMinutes() / 60));
    const mean = Math.round(baseLoad + amplitude * cycle + (Math.random() - 0.5) * 18);
    const lo80 = Number((mean * 0.95).toFixed(1));
    const hi80 = Number((mean * 1.05).toFixed(1));
    const lo95 = Number((mean * 0.92).toFixed(1));
    const hi95 = Number((mean * 1.08).toFixed(1));
    points.push({
      t: timestamp.toISOString(),
      mean,
      lo80,
      hi80,
      lo95,
      hi95,
    });
  }

  return {
    district_id: districtId,
    issued_at: now.toISOString(),
    horizon,
    points,
    model_version: 'stub_brms_ar_v0.0.1',
  };
}

export async function fetchForecast(districtId: number, horizon: number): Promise<ForecastResponse> {
  const normalizedHorizon = normalizeHorizon(horizon);
  const upstream = process.env.ANALYTICS_API_URL?.replace(/\/$/, '');

  if (upstream) {
    const search = new URLSearchParams({
      district_id: String(districtId),
      horizon: String(normalizedHorizon),
    });
    const response = await fetch(`${upstream}/forecast?${search.toString()}`, {
      next: { revalidate: 15 },
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(`Upstream error ${response.status}: ${message}`);
    }

    const payload = (await response.json()) as ForecastResponse;
    return payload;
  }

  return buildStubForecast(districtId, normalizedHorizon);
}

export { buildStubForecast };
