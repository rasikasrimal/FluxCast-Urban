import type { ForecastPoint, EmberDemandPoint } from './types';
import { getDemand } from './ember';
import { resampleDemandToHourly } from './demand';

export type ForecastRequest = {
  horizon?: number;
  demand?: Parameters<typeof getDemand>[0];
};

export type ForecastPayload = {
  issued_at: string;
  horizon: number;
  points: ForecastPoint[];
  demand: EmberDemandPoint[];
};

function clampHorizon(value: number | undefined): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 72;
  }
  return Math.min(Math.max(Math.round(value), 1), 168);
}

export async function getForecast(request: ForecastRequest = {}): Promise<ForecastPayload> {
  const horizon = clampHorizon(request.horizon);
  const demandPayload = await getDemand(request.demand ?? {});
  const demandSeries = demandPayload.data;
  const points = resampleDemandToHourly(demandSeries as EmberDemandPoint[], horizon);
  return {
    issued_at: demandPayload.stats?.timestamp ?? new Date().toISOString(),
    horizon,
    points,
    demand: demandSeries,
  };
}
