import { NextResponse } from 'next/server';
import { z } from 'zod';

const BASE = process.env.EMBER_BASE ?? 'https://api.ember-energy.org/v1';
const KEY = process.env.EMBER_API_KEY;

const baseQuerySchema = z.object({
  entity: z.string().optional(),
  entity_code: z.string().default('LKA'),
  start_date: z.string().default('2015-01'),
  end_date: z.string().optional(),
  series: z.string().optional(),
  fuel: z.string().optional(),
  is_aggregate_entity: z.string().default('false'),
  is_aggregate_series: z.string().default('false'),
  include_all_dates_value_range: z.string().default('true'),
});

export type EmberQuery = z.infer<typeof baseQuerySchema>;

function ensureKey() {
  if (!KEY) {
    return NextResponse.json({ error: 'Missing EMBER_API_KEY', status: 500 }, { status: 500 });
  }
  return null;
}

const RETRY_DELAYS = [300, 700, 1500];
const DEFAULT_TIMEOUT_MS = 15000;

function getTimeoutMs() {
  const raw = process.env.EMBER_TIMEOUT_MS;
  if (!raw) return DEFAULT_TIMEOUT_MS;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    return DEFAULT_TIMEOUT_MS;
  }
  return parsed;
}

async function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchFromEmber(
  path: string,
  params: Record<string, string | undefined>,
  init?: RequestInit,
): Promise<Response> {
  const keyCheck = ensureKey();
  if (keyCheck) {
    throw keyCheck;
  }

  const url = new URL(`${BASE.replace(/\/$/, '')}${path}`);
  Object.entries(params).forEach(([key, value]) => {
    if (typeof value === 'string' && value.length > 0) {
      url.searchParams.set(key, value);
    }
  });
  url.searchParams.set('api_key', KEY as string);

  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt += 1) {
    const controller = new AbortController();
    const timeoutMs = getTimeoutMs();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url.toString(), {
        ...init,
        signal: controller.signal,
        headers: {
          accept: 'application/json',
          ...(init?.headers ?? {}),
        },
        cache: 'no-store',
      });

      clearTimeout(timeout);

      if ((response.status >= 500 || response.status === 429) && attempt < RETRY_DELAYS.length) {
        await wait(RETRY_DELAYS[attempt]);
        continue;
      }

      return response;
    } catch (error) {
      clearTimeout(timeout);
      if (attempt >= RETRY_DELAYS.length) {
        throw error;
      }
      await wait(RETRY_DELAYS[attempt]);
    }
  }

  throw new Error('Unable to reach Ember API');
}

export function parseQuery<T extends z.ZodTypeAny>(req: Request, schema: T): z.infer<T> {
  const entries = Object.fromEntries(new URL(req.url).searchParams.entries());
  return schema.parse(entries);
}

export function handleUpstreamError(response: Response) {
  if (response.status === 403) {
    return NextResponse.json({ error: 'Invalid Ember API key', status: 403 }, { status: 403 });
  }
  if (response.status === 404) {
    return NextResponse.json({ error: 'Endpoint not found', status: 404 }, { status: 404 });
  }
  return NextResponse.json(
    { error: `Upstream ${response.status}`, status: response.status },
    { status: 502 },
  );
}

export { baseQuerySchema };
