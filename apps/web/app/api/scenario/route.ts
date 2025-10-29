import { NextRequest } from 'next/server';
import { fetchForecast } from '@/lib/forecast';
import { ForecastResponse, ScenarioRequest, ScenarioResponse } from '@/lib/types';

function applyScenario(baseline: ForecastResponse, request: ScenarioRequest): ScenarioResponse {
  const shiftPct = request.interventions.demand_shift?.pct ?? 0;
  const tempDelta = request.interventions.temp_delta_c ?? 0;
  const holiday = request.interventions.holiday ?? false;
  const shiftFactor = 1 + shiftPct / 100;
  const tempAdjustment = tempDelta * -8;
  const holidayAdjustment = holiday ? -12 : 0;

  const adjustedPoints = baseline.points.map((point) => {
    const mean = Math.round(point.mean * shiftFactor + tempAdjustment + holidayAdjustment);
    const ratio = point.mean === 0 ? 1 : mean / point.mean;
    return {
      ...point,
      mean,
      lo80: Number((point.lo80 * ratio).toFixed(1)),
      hi80: Number((point.hi80 * ratio).toFixed(1)),
      lo95: Number((point.lo95 * ratio).toFixed(1)),
      hi95: Number((point.hi95 * ratio).toFixed(1)),
    };
  });

  return {
    ...baseline,
    points: adjustedPoints,
    scenario_id: `stub-${Math.random().toString(36).slice(2, 8)}`,
  };
}

export async function POST(request: NextRequest) {
  let payload: ScenarioRequest;
  try {
    payload = (await request.json()) as ScenarioRequest;
  } catch (error) {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const districtId = payload.district_id ?? 12;
  const horizon = payload.horizon ?? 72;
  const upstream = process.env.ANALYTICS_API_URL?.replace(/\/$/, '');

  if (upstream) {
    try {
      const response = await fetch(`${upstream}/scenario`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(`Upstream error ${response.status}: ${message}`);
      }
      const data = (await response.json()) as ScenarioResponse;
      return Response.json(data, { status: 200 });
    } catch (error) {
      console.error('[api/scenario] upstream failure', error);
      return Response.json({ error: 'Failed to submit scenario' }, { status: 502 });
    }
  }

  const baseline = await fetchForecast(districtId, horizon);
  const scenario = applyScenario(baseline, payload);

  return Response.json(
    {
      ...scenario,
      baseline,
      scenario_blob: payload.interventions,
    },
    { status: 200 },
  );
}
