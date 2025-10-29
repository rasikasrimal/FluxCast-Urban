import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchFromEmber, handleUpstreamError, parseQuery, baseQuerySchema } from '../utils';

const demandQuery = baseQuerySchema.extend({
  include_all_dates_value_range: z.string().default('true'),
});

type DemandQuery = z.infer<typeof demandQuery>;

function extractRange(raw: unknown): { min?: number; max?: number } | undefined {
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

export async function GET(req: NextRequest) {
  const key = process.env.EMBER_API_KEY;
  if (!key) {
    return NextResponse.json({ error: 'Missing EMBER_API_KEY', status: 500 }, { status: 500 });
  }

  let query: DemandQuery;
  try {
    query = parseQuery(req, demandQuery);
  } catch (error) {
    return NextResponse.json({ error: 'Invalid query parameters', status: 400 }, { status: 400 });
  }

  const params: Record<string, string | undefined> = {
    entity: query.entity,
    entity_code: query.entity_code,
    start_date: query.start_date,
    end_date: query.end_date,
    is_aggregate_entity: query.is_aggregate_entity,
    include_all_dates_value_range: query.include_all_dates_value_range,
  };

  try {
    const response = await fetchFromEmber('/electricity-demand/monthly', params);
    if (response.status === 403 || response.status === 404 || !response.ok) {
      return handleUpstreamError(response);
    }

    const json = await response.json();
    const rows = Array.isArray(json?.data) ? json.data : [];
    const thin = rows
      .filter((row: any) => row && typeof row.demand_twh === 'number' && typeof row.date === 'string')
      .map((row: any) => ({
        date: row.date,
        demand_twh: row.demand_twh as number,
      }));

    const range = extractRange(json);

    return NextResponse.json({ raw: json, thin, range }, { status: 200 });
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }
    return NextResponse.json({ error: (error as Error).message ?? 'Network error', status: 500 }, { status: 500 });
  }
}
