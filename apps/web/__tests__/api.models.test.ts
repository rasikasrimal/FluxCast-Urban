import { Mock, afterEach, describe, expect, it, vi } from 'vitest';

const originalEnv = process.env.R_API_BASE;

afterEach(() => {
  process.env.R_API_BASE = originalEnv;
  vi.unstubAllGlobals();
});

describe('api/models/registry route', () => {
  it('returns stubbed registry sorted by issued desc when R service absent', async () => {
    delete process.env.R_API_BASE;
    const { GET } = await import('../app/api/models/registry/route');
    const response = await GET();
    const rows = (await response.json()) as Array<{ issued: string }>;
    expect(response.status).toBe(200);
    expect(rows[0].issued >= rows[1].issued).toBe(true);
  });

  it('proxies to R service and sorts results', async () => {
    process.env.R_API_BASE = 'https://r.example.com';
    const fakeFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { version: 'v1', issued: '2024-01-01', mae: 5, mape: 6, drift: 'med' },
        { version: 'v2', issued: '2025-02-01', mae: 4, mape: 5, drift: 'low' },
      ],
      text: async () => '',
    });
    vi.stubGlobal('fetch', fakeFetch);

    const { GET } = await import('../app/api/models/registry/route');
    const response = await GET();
    const rows = (await response.json()) as Array<{ issued: string }>;

    expect(response.status).toBe(200);
    expect(rows[0].issued).toBe('2025-02-01');
    expect(rows[1].issued).toBe('2024-01-01');
    expect((fakeFetch as unknown as Mock).mock.calls[0][0]).toMatch(/models\/registry/);
  });
});
