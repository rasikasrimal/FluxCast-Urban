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

const isServer = typeof window === 'undefined';

function hasEmberKey(): boolean {
  return !!process.env.EMBER_API_KEY;
}

function stubDemandSeries(): EmberDemandPoint[] {
  const base = [
    1.12, 1.08, 1.15, 1.18, 1.24, 1.29,
    1.31, 1.28, 1.22, 1.19, 1.16, 1.20,
  ];
  const year = 2024;
  return base.map((value, index) => {
    const month = (index + 1).toString().padStart(2, '0');
    return { date: `${year}-${month}`, demand_twh: Number(value.toFixed(3)) };
  });
}

function stubGenerationSeries(): EmberGenerationPoint[] {
  return [
    { date: '2024-01', series: 'Solar', generation_twh: 0.38, share_of_generation_pct: 12.4 },
    { date: '2024-01', series: 'Wind', generation_twh: 0.22, share_of_generation_pct: 7.1 },
    { date: '2024-02', series: 'Solar', generation_twh: 0.41, share_of_generation_pct: 13.1 },
    { date: '2024-02', series: 'Wind', generation_twh: 0.25, share_of_generation_pct: 8.2 },
  ];
}

function stubCapacitySeries(): EmberCapacityPoint[] {
  return [
    { date: '2024-01', series: 'Solar', capacity_gw: 1.8, capacity_w_per_capita: 82 },
    { date: '2024-01', series: 'Wind', capacity_gw: 1.1, capacity_w_per_capita: 52 },
    { date: '2024-02', series: 'Solar', capacity_gw: 1.82, capacity_w_per_capita: 83 },
  ];
}

function stubCISeries(): EmberCIPoint[] {
  return [
    { date: '2024-01', emissions_intensity_gco2_per_kwh: 482 },
    { date: '2024-02', emissions_intensity_gco2_per_kwh: 475 },
    { date: '2024-03', emissions_intensity_gco2_per_kwh: 469 },
  ];
}

function stubOptions(filter: string): string[] {
  if (filter === 'series') {
    return ['Solar', 'Wind', 'Hydro'];
  }
  if (filter === 'fuel') {
    return ['Renewables', 'Thermal'];
  }
  return ['LKA', 'MEA'];
}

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

async function fetchFromEmber(path: string, params: Record<string, string | undefined>) {
  const module = await import('../app/api/ember/utils');
  const fn = module.fetchFromEmber as (path: string, params: Record<string, string | undefined>) => Promise<Response>;
  return fn(path, params);
}

async function readEmberJSON(path: string, params: Record<string, string | undefined>) {
  try {
    if (!hasEmberKey()) {
      throw new Error('EMBER_STUB_FALLBACK');
    }
    const response = await fetchFromEmber(path, params);
    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      const text = await response.text();
      throw new Error(text || `Ember API ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    if ((error as Error).message === 'EMBER_STUB_FALLBACK') {
      return null;
    }
    if (error instanceof Response) {
      if (error.status === 404) {
        return null;
      }
      const text = await error.text();
      throw new Error(text || `Ember API ${error.status}`);
    }
    if (error instanceof Error && error.name === 'AbortError') {
      return null;
    }
    throw error;
  }
}

function extractDemandRange(raw: unknown): { min?: number; max?: number } | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const candidate = (raw as Record<string, unknown>).include_all_dates_value_range;
  if (!candidate || typeof candidate !== 'object') return undefined;
  const min = (candidate as Record<string, unknown>).min;
  const max = (candidate as Record<string, unknown>).max;
  return {
    min: typeof min === 'number' ? min : undefined,
    max: typeof max === 'number' ? max : undefined,
  };
}

function extractOptions(raw: unknown): string[] {
  if (!raw || typeof raw !== 'object') return [];
  const data = (raw as Record<string, unknown>).data;
  if (Array.isArray(data)) {
    return data
      .map((item) => {
        if (!item || typeof item !== 'object') return undefined;
        const value = (item as Record<string, unknown>).value;
        if (typeof value === 'string') return value;
        if (typeof value === 'number') return String(value);
        return undefined;
      })
      .filter((value): value is string => typeof value === 'string');
  }
  if (Array.isArray((raw as Record<string, unknown>).options)) {
    return ((raw as Record<string, unknown>).options as unknown[])
      .map((value) => (typeof value === 'string' ? value : undefined))
      .filter((value): value is string => typeof value === 'string');
  }
  return [];
}

async function getDemandDirect(params: DemandParams): Promise<EmberDemandPayload> {
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
    is_aggregate_entity: params.is_aggregate_entity,
    include_all_dates_value_range: params.include_all_dates_value_range,
  };
  const json = await readEmberJSON('/electricity-demand/monthly', query);
  const rows = Array.isArray(json?.data) ? json.data : json ? [] : stubDemandSeries();
  const thinSource = json ? rows : stubDemandSeries();
  const thin = rows
    .filter((row: any) => row && typeof row.demand_twh === 'number' && typeof row.date === 'string')
    .map((row: any) => ({
      date: row.date,
      demand_twh: row.demand_twh as number,
    }));
  const thinFinal = json ? thin : thinSource;
  const range = json ? extractDemandRange(json) : { min: 0.9, max: 1.4 };
  return { raw: json ?? { source: 'stub' }, thin: thinFinal, range };
}

async function getGenerationDirect(params: GenerationParams): Promise<EmberGenerationPayload> {
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
    series: params.series,
    fuel: params.fuel,
  };
  const json = await readEmberJSON('/electricity-generation/monthly', query);
  const rows = Array.isArray(json?.data) ? json.data : json ? [] : stubGenerationSeries();
  const thin = rows
    .filter(
      (row: any) =>
        row && typeof row.date === 'string' && typeof row.generation_twh === 'number' && typeof row.series === 'string',
    )
    .map((row: any) => ({
      date: row.date,
      series: row.series as string,
      generation_twh: row.generation_twh as number,
      share_of_generation_pct:
        typeof row.share_of_generation_pct === 'number' ? (row.share_of_generation_pct as number) : undefined,
    }));
  return { raw: json ?? { source: 'stub' }, thin: json ? thin : stubGenerationSeries() };
}

async function getCapacityDirect(params: CapacityParams): Promise<EmberCapacityPayload> {
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
    series: params.series,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
  };
  const json = await readEmberJSON('/installed-capacity/monthly', query);
  const rows = Array.isArray(json?.data) ? json.data : json ? [] : stubCapacitySeries();
  const thin = rows
    .filter(
      (row: any) =>
        row && typeof row.date === 'string' && typeof row.capacity_gw === 'number' && typeof row.series === 'string',
    )
    .map((row: any) => ({
      date: row.date,
      series: row.series as string,
      capacity_gw: row.capacity_gw as number,
      capacity_w_per_capita:
        typeof row.capacity_w_per_capita === 'number' ? (row.capacity_w_per_capita as number) : undefined,
    }));
  return { raw: json ?? { source: 'stub' }, thin: json ? thin : stubCapacitySeries() };
}

async function getCIDirect(params: CIParams): Promise<EmberCIPayload> {
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
  };
  const json = await readEmberJSON('/electricity-carbon-intensity/monthly', query);
  const rows = Array.isArray(json?.data) ? json.data : json ? [] : stubCISeries();
  const thin = rows
    .filter((row: any) => row && typeof row.date === 'string' && typeof row.emissions_intensity_gco2_per_kwh === 'number')
    .map((row: any) => ({
      date: row.date,
      emissions_intensity_gco2_per_kwh: row.emissions_intensity_gco2_per_kwh as number,
    }));
  return { raw: json ?? { source: 'stub' }, thin: json ? thin : stubCISeries() };
}

async function getOptionsDirect(
  dataset: string,
  temporal: string,
  filter: string,
  params: OptionsParams,
): Promise<EmberOptionsPayload> {
  const searchParams: Record<string, string | undefined> = { ...params };
  const json = await readEmberJSON(`/options/${dataset}/${temporal}/${filter}`, searchParams);
  const options = json ? extractOptions(json) : stubOptions(filter);
  return { raw: json ?? { source: 'stub' }, options };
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
  if (isServer && !resolveBaseUrl()) {
    const payload = await getDemandDirect(params);
    const thin = dedupeAndSortByDate<EmberDemandPoint>(payload.thin ?? []);
    return { raw: payload.raw, thin, range: payload.range };
  }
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
  if (isServer && !resolveBaseUrl()) {
    const payload = await getGenerationDirect(params);
    const thin = dedupeAndSortByDate<EmberGenerationPoint>(payload.thin ?? []);
    return { raw: payload.raw, thin };
  }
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
  if (isServer && !resolveBaseUrl()) {
    const payload = await getCapacityDirect(params);
    const thin = dedupeAndSortByDate<EmberCapacityPoint>(payload.thin ?? []);
    return { raw: payload.raw, thin };
  }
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
  if (isServer && !resolveBaseUrl()) {
    const payload = await getCIDirect(params);
    const thin = dedupeAndSortByDate<EmberCIPoint>(payload.thin ?? []);
    return { raw: payload.raw, thin };
  }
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
  if (isServer && !resolveBaseUrl()) {
    const payload = await getOptionsDirect(dataset, temporal, filter, params);
    const options = Array.from(new Set(payload.options ?? [])).sort();
    return { raw: payload.raw, options };
  }
  const query: QueryParams = { ...params };
  const payload = await apiFetch<EmberOptionsPayload>(
    `/api/ember/options/${dataset}/${temporal}/${filter}`,
    query,
  );
  const options = Array.from(new Set((payload.options ?? []).filter((value) => typeof value === 'string'))).sort();
  return { raw: payload.raw, options };
}
