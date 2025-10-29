import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const ORIGINAL_ENV = { ...process.env };

function mockFetchOnce(payload: unknown, status = 200) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(payload), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );
}

describe('Ember API routes', () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV, EMBER_API_KEY: 'test-key' };
  });

  it('proxies demand route and appends api_key', async () => {
    const mock = mockFetchOnce({ data: [{ date: '2025-01', demand_twh: 1.2 }] });
    vi.stubGlobal('fetch', mock);
    const { GET } = await import('../app/api/ember/demand/route');

    const request = new NextRequest('http://localhost/api/ember/demand?start_date=2020-01');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(body.thin)).toBe(true);
    const calledUrl = mock.mock.calls[0][0] as string;
    expect(calledUrl).toContain('start_date=2020-01');
    expect(calledUrl).toContain('api_key=test-key');
    expect(calledUrl).toContain('/electricity-demand/monthly');
    vi.unstubAllGlobals();
  });

  it('supports yearly demand queries', async () => {
    const mock = mockFetchOnce({ data: [{ date: '2024', demand_twh: 15.5, demand_mwh_per_capita: 0.7 }] });
    vi.stubGlobal('fetch', mock);
    const { GET } = await import('../app/api/ember/demand/route');

    const request = new NextRequest('http://localhost/api/ember/demand?temporal=yearly&start_date=2020-01');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.thin[0].date).toBe('2024');
    const calledUrl = mock.mock.calls[0][0] as string;
    expect(calledUrl).toContain('/electricity-demand/yearly');
    expect(calledUrl).not.toContain('start_date=2020-01-');
    vi.unstubAllGlobals();
  });

  it('surfaces 403 errors with consistent shape', async () => {
    const mock = mockFetchOnce({}, 403);
    vi.stubGlobal('fetch', mock);
    const { GET } = await import('../app/api/ember/demand/route');

    const request = new NextRequest('http://localhost/api/ember/demand');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body).toEqual({ error: 'Invalid Ember API key', status: 403 });
    vi.unstubAllGlobals();
  });

  it('maps not-found responses to 404', async () => {
    const mock = mockFetchOnce({}, 404);
    vi.stubGlobal('fetch', mock);
    const { GET } = await import('../app/api/ember/generation/route');

    const request = new NextRequest('http://localhost/api/ember/generation');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toBe('Endpoint not found');
    vi.unstubAllGlobals();
  });

  it('proxies power sector emissions', async () => {
    const mock = mockFetchOnce({ data: [{ date: '2024-01', series: 'Fossil', emissions_mtco2: 0.7 }] });
    vi.stubGlobal('fetch', mock);
    const { GET } = await import('../app/api/ember/emissions/route');

    const request = new NextRequest('http://localhost/api/ember/emissions?series=Fossil');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.thin[0].series).toBe('Fossil');
    const calledUrl = mock.mock.calls[0][0] as string;
    expect(calledUrl).toContain('/power-sector-emissions/monthly');
    vi.unstubAllGlobals();
  });
});
