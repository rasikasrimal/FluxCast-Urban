import { describe, expect, it } from 'vitest';
import { getEnergySnapshot } from '../lib/energy';
import { fetchForecast } from '../lib/forecast';
import ForecastBands from '../components/charts/ForecastBands';

describe('overview dashboard smoke test', () => {
  it('returns stubbed forecast data', async () => {
    const data = await fetchForecast(12, 24);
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
