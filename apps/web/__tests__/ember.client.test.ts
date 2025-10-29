import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function buildMock(payload: unknown) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
  );
}

describe('Ember client helpers', () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV, EMBER_API_KEY: 'test-key', NEXT_PUBLIC_API_BASE_URL: 'http://localhost' };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    process.env = { ...ORIGINAL_ENV };
  });

  it('deduplicates and sorts demand series', async () => {
    const mock = buildMock({
      raw: {},
      thin: [
        { date: '2024-03', demand_twh: 1.4, demand_mwh_per_capita: 0.75 },
        { date: '2024-01', demand_twh: 1.1, demand_mwh_per_capita: 0.7 },
        { date: '2024-01', demand_twh: 1.1, demand_mwh_per_capita: 0.7 },
      ],
    });
    vi.stubGlobal('fetch', mock);
    const { getDemand } = await import('../lib/ember');

    const result = await getDemand();
    expect(result.thin.map((row) => row.date)).toEqual(['2024-01', '2024-03']);
    expect(result.thin[0].demand_mwh_per_capita).toBe(0.7);
  });

  it('returns unique generation series', async () => {
    const mock = buildMock({
      raw: {},
      thin: [
        { date: '2023-12', series: 'Solar', generation_twh: 0.5 },
        { date: '2024-01', series: 'Solar', generation_twh: 0.55 },
      ],
    });
    vi.stubGlobal('fetch', mock);
    const { getGeneration } = await import('../lib/ember');

    const result = await getGeneration();
    expect(result.thin[0].date).toBe('2023-12');
    expect(result.thin[1].date).toBe('2024-01');
  });

  it('fetches power sector emissions', async () => {
    const mock = buildMock({
      raw: {},
      thin: [
        { date: '2024-01', series: 'Fossil', emissions_mtco2: 0.6 },
        { date: '2024-02', series: 'Fossil', emissions_mtco2: 0.55 },
      ],
    });
    vi.stubGlobal('fetch', mock);
    const { getEmissions } = await import('../lib/ember');

    const result = await getEmissions({ series: 'Fossil' });
    expect(result.thin).toHaveLength(2);
    expect(result.thin[0].series).toBe('Fossil');
  });
});
