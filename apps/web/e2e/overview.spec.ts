import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { getEnergySnapshot } from '../lib/energy';
import { fetchForecast as fetchForecastHelper } from '../lib/forecast';
import ForecastBands from '../components/charts/ForecastBands';

import { GET as getForecastRoute } from '../app/api/forecast/route';

const DEFAULT_REQUEST = new NextRequest('http://localhost/api/forecast?district_id=0&horizon=72');

describe('overview dashboard smoke test', () => {
  it('returns forecast data from route handler', async () => {
    const response = await getForecastRoute(DEFAULT_REQUEST);
    const data = (await response.json()) as { points: Array<unknown> };
    expect(response.status).toBe(200);
    expect(Array.isArray(data.points)).toBe(true);
    expect(data.points.length).toBeGreaterThan(0);
  });

  it('returns stubbed forecast data when helper fallback triggers', async () => {
    const data = await fetchForecastHelper(12, 24);
    expect(Array.isArray(data.points)).toBe(true);
    expect(data.points.length).toBeGreaterThan(0);
  });

  it('produces energy snapshot metrics for KPI row', async () => {
    const snapshot = await getEnergySnapshot(12, 24);
    expect(snapshot.currentMW).toBeGreaterThan(0);
    expect(snapshot.forecast.next1hMW).toBeGreaterThan(0);
  });

  it('exposes the forecast bands component for rendering', () => {
    expect(typeof ForecastBands).toBe('function');
  });
});
