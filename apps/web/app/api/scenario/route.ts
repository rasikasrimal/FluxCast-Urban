import { NextRequest, NextResponse } from 'next/server';
import { fetchForecast } from '@/lib/forecast';
import type { ForecastResponse, ScenarioRequest, ScenarioResponse } from '@/lib/types';

function normalizePayload(payload: ScenarioRequest): ScenarioRequest {
  const interventions = payload.interventions ?? {};
  return {
    district_id: payload.district_id,
    horizon: payload.horizon,
    interventions: {
      ...interventions,
      demand_shift: interventions.demand_shift
        ? { sector: interventions.demand_shift.sector, pct: interventions.demand_shift.pct }
        : undefined,
    },
  };
}

function applyLocalScenario(baseline: ForecastResponse, request: ScenarioRequest): ScenarioResponse {
  const demandShiftPct = request.interventions.demand_shift?.pct ?? 0;
  const tempDelta = request.interventions.temp_delta_c ?? 0;
  const holiday = request.interventions.holiday ?? false;

  const tempEffect = tempDelta * 0.6;
  const commercialEffect = (demandShiftPct / 10) * -0.4;
  const holidayFactor = holiday ? 0.98 : 1;

  const points = baseline.points.map((point) => {
    const adjustedMean = Math.max((point.mean + tempEffect + commercialEffect) * holidayFactor, 0);
    const ratio = point.mean === 0 ? 1 : adjustedMean / point.mean;
    return {
      ...point,
      mean: Number(adjustedMean.toFixed(1)),
      lo80: Number((point.lo80 * ratio).toFixed(1)),
      hi80: Number((point.hi80 * ratio).toFixed(1)),
      lo95: Number((point.lo95 * ratio).toFixed(1)),
      hi95: Number((point.hi95 * ratio).toFixed(1)),
    };
  });

  return {
    ...baseline,
    points,
    scenario: {
      applied: true,
      params: request.interventions,
    },
    baseline,
  };
}

async function forwardToR(payload: ScenarioRequest): Promise<Response | null> {
  const base = process.env.R_API_BASE?.replace(/\/$/, '');
  if (!base) return null;
  try {
    const response = await fetch(`${base}/scenario`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return response;
  } catch (error) {
    console.error('[api/scenario] forward failure', error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  let payload: ScenarioRequest;
  try {
    payload = normalizePayload((await request.json()) as ScenarioRequest);
  } catch (error) {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!payload || typeof payload.district_id !== 'number' || typeof payload.horizon !== 'number') {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const forwarded = await forwardToR(payload);
  if (forwarded) {
    if (!forwarded.ok) {
      const message = await forwarded.text();
      return NextResponse.json({ error: message || 'Scenario upstream error' }, { status: forwarded.status });
    }
    const data = (await forwarded.json()) as ScenarioResponse;
    return NextResponse.json(data, { status: 200 });
  }

  try {
    const baseline = await fetchForecast(payload.district_id, payload.horizon);
    const scenario = applyLocalScenario(baseline, payload);
    return NextResponse.json(scenario, { status: 200 });
  } catch (error) {
    console.error('[api/scenario] simulation failed', error);
    return NextResponse.json({ error: 'Failed to simulate scenario' }, { status: 502 });
  }
}
