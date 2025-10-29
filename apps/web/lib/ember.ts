import type {
  EmberCapacityPayload,
  EmberCIPayload,
  EmberDemandPayload,
  EmberEmissionsPayload,
  EmberGenerationPayload,
  EmberOptionsPayload,
} from './types';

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

type OptionsParams = Record<string, string | undefined>;

const EMBER_BASE = process.env.EMBER_BASE ?? 'https://api.ember-energy.org/v1';
const EMBER_KEY = process.env.EMBER_API_KEY;
const RETRY_DELAYS = [500, 1000, 2000];

function sanitizeTemporal(value?: string): Temporal {
  return value === 'yearly' ? 'yearly' : 'monthly';
}

function ensureKey() {
  if (!EMBER_KEY) {
    throw new Error('Missing EMBER_API_KEY environment variable');
  }
}

async function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestEmber<T>(path: string, params: Record<string, string | undefined>): Promise<T> {
  ensureKey();

  const url = new URL(`${EMBER_BASE.replace(/\/$/, '')}${path}`);
  Object.entries(params).forEach(([key, value]) => {
    if (typeof value === 'string' && value.length > 0) {
      url.searchParams.set(key, value);
    }
  });
  url.searchParams.set('api_key', EMBER_KEY as string);

  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { accept: 'application/json' },
        cache: 'no-store',
      });
      clearTimeout(timeout);

      if ((response.status === 429 || response.status >= 500) && attempt < RETRY_DELAYS.length) {
        await wait(RETRY_DELAYS[attempt]);
        continue;
      }

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || `Ember API ${response.status}`);
      }

      return (await response.json()) as T;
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

export async function getDemand(params: DemandParams = {}): Promise<EmberDemandPayload> {
  const temporal = sanitizeTemporal(params.temporal);
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code ?? 'LKA',
    start_date: params.start_date ?? '2015-01',
    end_date: params.end_date,
    is_aggregate_entity: params.is_aggregate_entity,
    include_all_dates_value_range: params.include_all_dates_value_range,
  };
  return requestEmber<EmberDemandPayload>(`/electricity-demand/${temporal}`, query);
}

export async function getGeneration(params: GenerationParams = {}): Promise<EmberGenerationPayload> {
  const temporal = sanitizeTemporal(params.temporal);
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code ?? 'LKA',
    start_date: params.start_date ?? '2015-01',
    end_date: params.end_date,
    series: params.series,
    fuel: params.fuel,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
  };
  return requestEmber<EmberGenerationPayload>(`/electricity-generation/${temporal}`, query);
}

export async function getCapacity(params: CapacityParams = {}): Promise<EmberCapacityPayload> {
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code ?? 'LKA',
    start_date: params.start_date ?? '2016-01',
    end_date: params.end_date,
    series: params.series,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
  };
  return requestEmber<EmberCapacityPayload>('/installed-capacity/monthly', query);
}

export async function getCarbonIntensity(params: CIParams = {}): Promise<EmberCIPayload> {
  const temporal = sanitizeTemporal(params.temporal);
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code ?? 'LKA',
    start_date: params.start_date ?? '2015-01',
    end_date: params.end_date,
  };
  return requestEmber<EmberCIPayload>(`/electricity-carbon-intensity/${temporal}`, query);
}

export async function getEmissions(params: EmissionsParams = {}): Promise<EmberEmissionsPayload> {
  const temporal = sanitizeTemporal(params.temporal);
  const query: Record<string, string | undefined> = {
    entity: params.entity,
    entity_code: params.entity_code ?? 'LKA',
    start_date: params.start_date ?? '2015-01',
    end_date: params.end_date,
    series: params.series,
    is_aggregate_entity: params.is_aggregate_entity,
    is_aggregate_series: params.is_aggregate_series,
  };
  return requestEmber<EmberEmissionsPayload>(`/electricity-emissions/${temporal}`, query);
}

export async function getOptions(dataset: string, temporal: Temporal, filter: string, params: OptionsParams = {}): Promise<EmberOptionsPayload> {
  const query: Record<string, string | undefined> = { ...params };
  return requestEmber<EmberOptionsPayload>(`/options/${dataset}/${temporal}/${filter}`, query);
}
