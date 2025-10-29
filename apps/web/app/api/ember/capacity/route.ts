import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { baseQuerySchema, fetchFromEmber, handleUpstreamError, parseQuery } from '../utils';

const capacityQuery = baseQuerySchema.extend({
  series: z.string().default('Solar,Wind'),
  start_date: z.string().default('2016-01'),
  is_aggregate_series: z.string().default('false'),
});

type CapacityQuery = z.infer<typeof capacityQuery>;

export async function GET(req: NextRequest) {
  const key = process.env.EMBER_API_KEY;
  if (!key) {
    return NextResponse.json({ error: 'Missing EMBER_API_KEY', status: 500 }, { status: 500 });
  }

  let query: CapacityQuery;
  try {
    query = parseQuery(req, capacityQuery);
  } catch (error) {
    return NextResponse.json({ error: 'Invalid query parameters', status: 400 }, { status: 400 });
  }

  const params: Record<string, string | undefined> = {
    entity: query.entity,
    entity_code: query.entity_code,
    start_date: query.start_date,
    end_date: query.end_date,
    series: query.series,
    is_aggregate_entity: query.is_aggregate_entity,
    is_aggregate_series: query.is_aggregate_series,
  };

  try {
    const response = await fetchFromEmber('/installed-capacity/monthly', params);
    if (response.status === 403 || response.status === 404 || !response.ok) {
      return handleUpstreamError(response);
    }

    const json = await response.json();
    const rows = Array.isArray(json?.data) ? json.data : [];
    const thin = rows
      .filter(
        (row: any) => row && typeof row.date === 'string' && typeof row.capacity_gw === 'number' && typeof row.series === 'string',
      )
      .map((row: any) => ({
        date: row.date,
        series: row.series as string,
        capacity_gw: row.capacity_gw as number,
        capacity_w_per_capita:
          typeof row.capacity_w_per_capita === 'number' ? (row.capacity_w_per_capita as number) : undefined,
      }));

    return NextResponse.json({ raw: json, thin }, { status: 200 });
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }
    return NextResponse.json({ error: (error as Error).message ?? 'Network error', status: 500 }, { status: 500 });
  }
}
