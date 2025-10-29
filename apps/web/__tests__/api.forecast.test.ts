import { Mock, afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('../lib/electricitymaps', () => ({
  getHistoryCarbonIntensityLK: vi.fn(),
  getLatestCarbonIntensityLK: vi.fn(),
  getMixOrLoadIfAvailableLK: vi.fn(),
}));

vi.mock('../lib/weather', () => ({
  fetchWeather: vi.fn(),
  seedDistrictCoords: {
    0: { lat: 0, lon: 0, name: 'Mock' },
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('api/forecast route', () => {
  it('returns normalized forecast with synthesized bounds when missing', async () => {
    const { getHistoryCarbonIntensityLK } = await import('../lib/electricitymaps');
    const { fetchWeather } = await import('../lib/weather');
    (getHistoryCarbonIntensityLK as unknown as Mock).mockResolvedValue([
      { datetime: '2025-01-01T00:00:00Z', value: 100 },
      { datetime: '2025-01-01T01:00:00Z', value: 105 },
    ]);
    (fetchWeather as unknown as Mock).mockResolvedValue({});

    const { GET } = await import('../app/api/forecast/route');
    const request = new NextRequest('http://localhost/api/forecast?district_id=0&horizon=2');
    const response = await GET(request);
    const payload = (await response.json()) as { points: Array<{ mean: number; lo80: number; hi95: number }> };

    expect(response.status).toBe(200);
    expect(payload.points).toHaveLength(2);
    expect(payload.points[0].lo80).toBeLessThan(payload.points[0].mean);
    expect(payload.points[0].hi95).toBeGreaterThan(payload.points[0].mean);
  });

  it('returns error when forecast helper throws', async () => {
    const forecastModule = await import('../lib/forecast');
    const spy = vi.spyOn(forecastModule, 'fetchForecast').mockRejectedValueOnce(new Error('boom'));
    const { GET } = await import('../app/api/forecast/route');
    const request = new NextRequest('http://localhost/api/forecast?district_id=0&horizon=2');
    const response = await GET(request);
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(502);
    expect(body.error).toMatch(/Failed to load forecast/);
    spy.mockRestore();
  });
});
