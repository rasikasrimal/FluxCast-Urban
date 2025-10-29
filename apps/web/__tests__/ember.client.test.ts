import { afterEach, describe, expect, it, vi } from 'vitest';

function buildMock(payload: unknown) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
  );
}

describe('Ember client helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('deduplicates and sorts demand series', async () => {
    const mock = buildMock({
      raw: {},
      thin: [
        { date: '2024-03', demand_twh: 1.4 },
        { date: '2024-01', demand_twh: 1.1 },
        { date: '2024-01', demand_twh: 1.1 },
      ],
    });
    vi.stubGlobal('fetch', mock);
    const { getDemand } = await import('../lib/ember');

    const result = await getDemand();
    expect(result.thin.map((row) => row.date)).toEqual(['2024-01', '2024-03']);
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
});
