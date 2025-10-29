import { setTimeout as sleep } from 'node:timers/promises';

export type CarbonIntensityPoint = {
  datetime: string;
  value: number;
  low?: number;
  high?: number;
};

type CarbonIntensityHistoryResponse = {
  history?: Array<{
    datetime?: string;
    carbonIntensity?: {
      value?: number;
      low?: number;
      high?: number;
    };
    value?: number;
    low?: number;
    high?: number;
  }>;
};

type CarbonIntensityLatestResponse = {
  datetime?: string;
  carbonIntensity?: {
    value?: number;
    low?: number;
    high?: number;
  };
  value?: number;
  low?: number;
  high?: number;
};

const DEFAULT_BASE = 'https://api.electricitymap.org/v3';
const MAX_ATTEMPTS = 3;

function getBaseUrl() {
  return process.env.ELECTRICITYMAPS_BASE?.replace(/\/$/, '') ?? DEFAULT_BASE;
}

function getToken() {
  return process.env.ELECTRICITYMAPS_TOKEN;
}

async function request<T>(path: string, init?: RequestInit, attempt = 1): Promise<T> {
  const base = getBaseUrl();
  const token = getToken();

  if (!token) {
    throw new Error('Missing ELECTRICITYMAPS_TOKEN');
  }

  const headers = new Headers(init?.headers);
  headers.set('auth-token', token);
  headers.set('accept', 'application/json');

  const response = await fetch(`${base}${path}`, {
    ...init,
    headers,
  });

  if (response.status === 429 || response.status >= 500) {
    if (attempt < MAX_ATTEMPTS) {
      const backoff = 200 * 2 ** (attempt - 1);
      await sleep(backoff);
      return request<T>(path, init, attempt + 1);
    }
    throw new Error(`Electricity Maps request failed: ${response.status}`);
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Electricity Maps error ${response.status}: ${message}`);
  }

  return (await response.json()) as T;
}

function normalizePoint(input: CarbonIntensityLatestResponse): CarbonIntensityPoint | null {
  const datetime = input.datetime ?? null;
  const value = input.carbonIntensity?.value ?? input.value;
  if (!datetime || typeof value !== 'number') {
    return null;
  }
  const low = input.carbonIntensity?.low ?? input.low;
  const high = input.carbonIntensity?.high ?? input.high;
  return { datetime, value, low: typeof low === 'number' ? low : undefined, high: typeof high === 'number' ? high : undefined };
}

export async function getLatestCarbonIntensityLK(): Promise<CarbonIntensityPoint> {
  const data = await request<CarbonIntensityLatestResponse>(`/carbon-intensity/latest?zone=LK`, {
    next: { revalidate: 15 },
  });
  const point = normalizePoint(data);
  if (!point) {
    throw new Error('Electricity Maps latest payload missing value');
  }
  return point;
}

export async function getHistoryCarbonIntensityLK(fromISO?: string, toISO?: string): Promise<CarbonIntensityPoint[]> {
  const params = new URLSearchParams({ zone: 'LK' });
  if (fromISO) params.set('start', fromISO);
  if (toISO) params.set('end', toISO);
  const query = params.toString();
  const data = await request<CarbonIntensityHistoryResponse>(`/carbon-intensity/history?${query}`, {
    next: { revalidate: 15 },
  });
  const raw = Array.isArray(data.history) ? data.history : [];
  return raw
    .map((entry) =>
      normalizePoint({
        datetime: entry.datetime,
        carbonIntensity: entry.carbonIntensity ?? {
          value: entry.value,
          low: entry.low,
          high: entry.high,
        },
        value: entry.value,
        low: entry.low,
        high: entry.high,
      }),
    )
    .filter((point): point is CarbonIntensityPoint => Boolean(point));
}

export async function getMixOrLoadIfAvailableLK(): Promise<unknown | null> {
  try {
    const token = getToken();
    if (!token) return null;
    const data = await request<unknown>(`/power-breakdown/latest?zone=LK`, {
      next: { revalidate: 60 },
    });
    return data;
  } catch (error) {
    console.warn('[electricitymaps] mix fetch failed', error);
    return null;
  }
}
