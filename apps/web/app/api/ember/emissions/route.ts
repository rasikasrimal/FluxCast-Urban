import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { baseQuerySchema, fetchFromEmber, handleUpstreamError, parseQuery } from '../utils';

const emissionsQuery = baseQuerySchema.extend({
  temporal: z.enum(['monthly', 'yearly']).default('monthly'),
  series: z.string().optional(),
});

type EmissionsQuery = z.infer<typeof emissionsQuery>;

function clampToYear(value: string | undefined): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (/^\d{4}$/.test(value)) return value;
  if (value.length >= 4 && /^\d{4}/.test(value)) {
    return value.slice(0, 4);
  }
  return value;
}

export async function GET(req: NextRequest) {
  const key = process.env.EMBER_API_KEY;
  if (!key) {
    return NextResponse.json({ error: 'Missing EMBER_API_KEY', status: 500 }, { status: 500 });
  }

  let query: EmissionsQuery;
  try {
    query = parseQuery(req, emissionsQuery);
  } catch (error) {
    return NextResponse.json({ error: 'Invalid query parameters', status: 400 }, { status: 400 });
  }

  const params: Record<string, string | undefined> = {
    entity: query.entity,
    entity_code: query.entity_code,
    start_date: query.temporal === 'yearly' ? clampToYear(query.start_date) : query.start_date,
    end_date: query.temporal === 'yearly' ? clampToYear(query.end_date) : query.end_date,
    series: query.series,
    is_aggregate_entity: query.is_aggregate_entity,
    is_aggregate_series: query.is_aggregate_series,
  };

  try {
    const response = await fetchFromEmber(`/power-sector-emissions/${query.temporal}`, params);
    if (response.status === 403 || response.status === 404 || !response.ok) {
      return handleUpstreamError(response);
    }

    const json = await response.json();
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

    return NextResponse.json({ raw: json, thin }, { status: 200 });
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }
    return NextResponse.json({ error: (error as Error).message ?? 'Network error', status: 500 }, { status: 500 });
  }
}
