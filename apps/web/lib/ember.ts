import {
  EmberCapacityPayload,
  EmberCapacityPoint,
  EmberCIPayload,
  EmberCIPoint,
  EmberDemandPayload,
  EmberDemandPoint,
  EmberGenerationPayload,
  EmberGenerationPoint,
  EmberOptionsPayload,
} from './types';

type QueryParams = Record<string, string | undefined>;

type DemandParams = Partial<{
  entity: string;
  entity_code: string;
  start_date: string;
  end_date: string;
  is_aggregate_entity: string;
  include_all_dates_value_range: string;
}>;

type GenerationParams = Partial<{
  entity: string;
  entity_code: string;
  start_date: string;
  end_date: string;
  series: string;
  fuel: string;
  is_aggregate_entity: string;
  is_aggregate_series: string;
}>;

type CapacityParams = Partial<{
  entity: string;
  entity_code: string;
  start_date: string;
  end_date: string;
  series: string;
  is_aggregate_entity: string;
  is_aggregate_series: string;
}>;

type CIParams = Partial<{
  entity: string;
  entity_code: string;
  start_date: string;
  end_date: string;
}>;

type OptionsParams = Partial<QueryParams>;

function resolveBaseUrl() {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
  }
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return '';
}

function buildUrl(path: string, params?: QueryParams): string {
  const base = resolveBaseUrl();
  const isAbsolute = path.startsWith('http');
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (typeof value === 'string') {
        searchParams.set(key, value);
      }
    });
  }
  const search = searchParams.toString();
  if (!isAbsolute && (typeof window === 'undefined' || !base)) {
    return `${path}${search ? `?${search}` : ''}`;
  }
  const url = path.startsWith('http') ? new URL(path) : new URL(path, base.endsWith('/') ? base : `${base}/`);
  if (search) {
    url.search = search;
  }
  return url.toString();
}

async function apiFetch<T>(path: string, params?: QueryParams): Promise<T> {
  const url = buildUrl(path, params);
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Request failed ${response.status}: ${message}`);
  }
  return (await response.json()) as T;
}

function dedupeAndSortByDate<T extends { date: string }>(rows: T[]): T[] {
  const map = new Map<string, T>();
  rows.forEach((row) => {
    if (!map.has(row.date)) {
      map.set(row.date, row);
    } else {
      map.set(row.date, row);
    }
  });
  return Array.from(map.values()).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export async function getDemand(params: DemandParams = {}): Promise<EmberDemandPayload> {
  const query: QueryParams = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
    is_aggregate_entity: params.is_aggregate_entity,
    include_all_dates_value_range: params.include_all_dates_value_range,
  };
  const payload = await apiFetch<EmberDemandPayload>('/api/ember/demand', query);
  const thin = dedupeAndSortByDate<EmberDemandPoint>(payload.thin ?? []);
  return { raw: payload.raw, thin, range: payload.range };
}

export async function getGeneration(params: GenerationParams = {}): Promise<EmberGenerationPayload> {
  const query: QueryParams = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
    series: params.series,
    fuel: params.fuel,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
  };
  const payload = await apiFetch<EmberGenerationPayload>('/api/ember/generation', query);
  const thin = dedupeAndSortByDate<EmberGenerationPoint>(payload.thin ?? []);
  return { raw: payload.raw, thin };
}

export async function getCapacity(params: CapacityParams = {}): Promise<EmberCapacityPayload> {
  const query: QueryParams = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
    series: params.series,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
  };
  const payload = await apiFetch<EmberCapacityPayload>('/api/ember/capacity', query);
  const thin = dedupeAndSortByDate<EmberCapacityPoint>(payload.thin ?? []);
  return { raw: payload.raw, thin };
}

export async function getCI(params: CIParams = {}): Promise<EmberCIPayload> {
  const query: QueryParams = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
  };
  const payload = await apiFetch<EmberCIPayload>('/api/ember/ci', query);
  const thin = dedupeAndSortByDate<EmberCIPoint>(payload.thin ?? []);
  return { raw: payload.raw, thin };
}

export async function getOptions(dataset: string, temporal: string, filter: string, params: OptionsParams = {}): Promise<EmberOptionsPayload> {
  const query: QueryParams = { ...params };
  const payload = await apiFetch<EmberOptionsPayload>(
    `/api/ember/options/${dataset}/${temporal}/${filter}`,
    query,
  );
  const options = Array.from(new Set((payload.options ?? []).filter((value) => typeof value === 'string'))).sort();
  return { raw: payload.raw, options };
}
