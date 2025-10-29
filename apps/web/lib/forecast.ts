import type { EmberDemandPoint, ForecastPoint } from './types';
import { getDemand } from './ember';
import { resampleDemandToHourly } from './demand';

export type ForecastRequest = {
  entity?: string;
  entity_code?: string;
  start_date?: string;
  end_date?: string;
  horizon?: number;
};

export type ForecastPayload = {
  issued_at: string;
  horizon: number;
  district_id: string;
  points: ForecastPoint[];
  source: 'ember-energy';
  range?: { min?: number; max?: number };
  raw?: unknown;
};

function deriveIssuedAt(series: EmberDemandPoint[]): string {
  const latest = series.at(-1);
  if (!latest) {
    return new Date().toISOString();
  }
  // Ember provides YYYY-MM strings; treat them as the first day of the month UTC.
  return `${latest.date}-01T00:00:00Z`;
}

function clampHorizon(value: number | undefined): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 72;
  }
  return Math.min(Math.max(Math.round(value), 1), 168);
}

export async function fetchForecast(request: ForecastRequest = {}): Promise<ForecastPayload> {
  const horizon = clampHorizon(request.horizon);
  const demand = await getDemand({
    entity: request.entity,
    entity_code: request.entity_code,
    start_date: request.start_date,
    end_date: request.end_date,
  });

  const demandSeries = (demand.thin ?? []) as EmberDemandPoint[];
  const points = resampleDemandToHourly(demandSeries, horizon, demand.range);
  const issuedAt = deriveIssuedAt(demandSeries);

  const identifier = request.entity_code ?? request.entity ?? 'metro-core';

  return {
    issued_at: issuedAt,
    horizon,
    district_id: identifier,
    points,
    range: demand.range,
    source: 'ember-energy',
    raw: demand.raw,
  };
}

