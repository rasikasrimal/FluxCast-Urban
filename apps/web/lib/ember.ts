import {
  EmberCapacityPayload,
  EmberCapacityPoint,
  EmberCIPayload,
  EmberCIPoint,
  EmberDemandPayload,
  EmberDemandPoint,
  EmberEmissionsPayload,
  EmberEmissionsPoint,
  EmberGenerationPayload,
  EmberGenerationPoint,
  EmberOptionsPayload,
} from './types';

type QueryParams = Record<string, string | undefined>;

type Temporal = 'monthly' | 'yearly';

type DemandParams = Partial<{
  temporal: Temporal;
  entity: string;
  entity_code: string;
  start_date: string;
  end_date: string;
  is_aggregate_entity: string;
  include_all_dates_value_range: string;
}>;

type GenerationParams = Partial<{
  temporal: Temporal;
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
  temporal: Temporal;
  entity: string;
  entity_code: string;
  start_date: string;
  end_date: string;
}>;

type EmissionsParams = Partial<{
  temporal: Temporal;
  entity: string;
  entity_code: string;
  start_date: string;
  end_date: string;
  series: string;
  is_aggregate_entity: string;
  is_aggregate_series: string;
}>;

type OptionsParams = Partial<QueryParams>;

const isServer = typeof window === 'undefined';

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
    const response = await fetchFromEmber(path, params);
    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || `Ember API ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    if (error instanceof Response) {
      const text = await error.text();
      throw new Error(text || `Ember API ${error.status}`);
    }
    throw error;
  }
}

function parseRangeCandidate(candidate: unknown): { min?: number; max?: number } | undefined {
  if (!candidate) return undefined;
  if (typeof candidate === 'string') {
    const parts = candidate.split(',');
    const range: { min?: number; max?: number } = {};
    parts.forEach((part) => {
      const [key, value] = part.split('=').map((segment) => segment.trim());
      const numeric = Number(value);
      if (key === 'min' && Number.isFinite(numeric)) {
        range.min = numeric;
      }
      if (key === 'max' && Number.isFinite(numeric)) {
        range.max = numeric;
      }
    });
    if (typeof range.min === 'number' || typeof range.max === 'number') {
      return range;
    }
    return undefined;
  }
  if (typeof candidate === 'object') {
    const min = (candidate as Record<string, unknown>).min;
    const max = (candidate as Record<string, unknown>).max;
    return {
      min: typeof min === 'number' ? (min as number) : undefined,
      max: typeof max === 'number' ? (max as number) : undefined,
    };
  }
  return undefined;
}

function extractRange(raw: unknown): { min?: number; max?: number } | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const direct = parseRangeCandidate((raw as Record<string, unknown>).include_all_dates_value_range);
  if (direct) return direct;
  const stats = (raw as Record<string, unknown>).stats;
  if (stats && typeof stats === 'object') {
    const candidate =
      (stats as Record<string, unknown>).include_all_dates_value_range ??
      (stats as Record<string, unknown>).query_all_dates_value_range;
    return parseRangeCandidate(candidate);
  }
  return undefined;
}

function clampToYear(value: string | undefined): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (/^\d{4}$/.test(value)) return value;
  if (value.length >= 4 && /^\d{4}/.test(value)) {
    return value.slice(0, 4);
  }
  return value;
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
  const temporal: Temporal = params.temporal ?? 'monthly';
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: temporal === 'yearly' ? clampToYear(params.start_date) : params.start_date,
    end_date: temporal === 'yearly' ? clampToYear(params.end_date) : params.end_date,
    is_aggregate_entity: params.is_aggregate_entity,
    include_all_dates_value_range: params.include_all_dates_value_range,
  };
  const json = await readEmberJSON(`/electricity-demand/${temporal}`, query);
  const rows = Array.isArray(json?.data) ? json.data : [];
  const thin = rows
    .filter((row: any) => row && typeof row.demand_twh === 'number' && typeof row.date === 'string')
    .map((row: any) => ({
      date: row.date,
      demand_twh: row.demand_twh as number,
      demand_mwh_per_capita:
        typeof row.demand_mwh_per_capita === 'number' ? (row.demand_mwh_per_capita as number) : undefined,
    }));
  const range = extractRange(json);
  return { raw: json, thin, range };
}

async function getGenerationDirect(params: GenerationParams): Promise<EmberGenerationPayload> {
  const temporal: Temporal = params.temporal ?? 'monthly';
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: temporal === 'yearly' ? clampToYear(params.start_date) : params.start_date,
    end_date: temporal === 'yearly' ? clampToYear(params.end_date) : params.end_date,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
    series: params.series,
    fuel: params.fuel,
  };
  const json = await readEmberJSON(`/electricity-generation/${temporal}`, query);
  const rows = Array.isArray(json?.data) ? json.data : [];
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
  return { raw: json, thin };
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
  const rows = Array.isArray(json?.data) ? json.data : [];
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
  return { raw: json, thin };
}

async function getCIDirect(params: CIParams): Promise<EmberCIPayload> {
  const temporal: Temporal = params.temporal ?? 'monthly';
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: temporal === 'yearly' ? clampToYear(params.start_date) : params.start_date,
    end_date: temporal === 'yearly' ? clampToYear(params.end_date) : params.end_date,
  };
  const json = await readEmberJSON(`/carbon-intensity/${temporal}`, query);
  const rows = Array.isArray(json?.data) ? json.data : [];
  const thin = rows
    .filter((row: any) => row && typeof row.date === 'string' && typeof row.emissions_intensity_gco2_per_kwh === 'number')
    .map((row: any) => ({
      date: row.date,
      emissions_intensity_gco2_per_kwh: row.emissions_intensity_gco2_per_kwh as number,
    }));
  return { raw: json, thin };
}

async function getEmissionsDirect(params: EmissionsParams): Promise<EmberEmissionsPayload> {
  const temporal: Temporal = params.temporal ?? 'monthly';
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: temporal === 'yearly' ? clampToYear(params.start_date) : params.start_date,
    end_date: temporal === 'yearly' ? clampToYear(params.end_date) : params.end_date,
    series: params.series,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
  };
  const json = await readEmberJSON(`/power-sector-emissions/${temporal}`, query);
  const rows = Array.isArray(json?.data) ? json.data : [];
  const thin = rows
    .filter(
      (row: any) =>
        row && typeof row.date === 'string' && typeof row.emissions_mtco2 === 'number' && typeof row.series === 'string',
    )
    .map((row: any) => ({
      date: row.date,
      series: row.series as string,
      emissions_mtco2: row.emissions_mtco2 as number,
      share_of_emissions_pct:
        typeof row.share_of_emissions_pct === 'number' ? (row.share_of_emissions_pct as number) : undefined,
    }));
  return { raw: json, thin };
}

async function getOptionsDirect(
  dataset: string,
  temporal: string,
  filter: string,
  params: OptionsParams,
): Promise<EmberOptionsPayload> {
  const searchParams: Record<string, string | undefined> = { ...params };
  const json = await readEmberJSON(`/options/${dataset}/${temporal}/${filter}`, searchParams);
  const options = extractOptions(json);
  return { raw: json, options };
}

function dedupeAndSortByDate<T extends { date: string; series?: string }>(rows: T[]): T[] {
  const map = new Map<string, T>();
  rows.forEach((row) => {
    const key = `${row.date}-${typeof row.series === 'string' ? row.series : ''}`;
    map.set(key, row);
  });
  return Array.from(map.values()).sort((a, b) => {
    if (a.date < b.date) return -1;
    if (a.date > b.date) return 1;
    const aSeries = typeof a.series === 'string' ? a.series : '';
    const bSeries = typeof b.series === 'string' ? b.series : '';
    return aSeries.localeCompare(bSeries);
  });
}

export async function getDemand(params: DemandParams = {}): Promise<EmberDemandPayload> {
  if (isServer && !resolveBaseUrl()) {
    const payload = await getDemandDirect(params);
    const thin = dedupeAndSortByDate<EmberDemandPoint>(payload.thin ?? []);
    return { raw: payload.raw, thin, range: payload.range };
  }
  const query: QueryParams = {
    temporal: params.temporal,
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
    temporal: params.temporal,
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
    temporal: params.temporal,
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
  };
  const payload = await apiFetch<EmberCIPayload>('/api/ember/ci', query);
  const thin = dedupeAndSortByDate<EmberCIPoint>(payload.thin ?? []);
  return { raw: payload.raw, thin };
}

export async function getEmissions(params: EmissionsParams = {}): Promise<EmberEmissionsPayload> {
  if (isServer && !resolveBaseUrl()) {
    const payload = await getEmissionsDirect(params);
    const thin = dedupeAndSortByDate<EmberEmissionsPoint>(payload.thin ?? []);
    return { raw: payload.raw, thin };
  }
  const query: QueryParams = {
    temporal: params.temporal,
    entity: params.entity,
    entity_code: params.entity_code,
    start_date: params.start_date,
    end_date: params.end_date,
    series: params.series,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
  };
  const payload = await apiFetch<EmberEmissionsPayload>('/api/ember/emissions', query);
  const thin = dedupeAndSortByDate<EmberEmissionsPoint>(payload.thin ?? []);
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
