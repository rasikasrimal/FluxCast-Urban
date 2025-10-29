import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { baseQuerySchema, fetchFromEmber, handleUpstreamError, parseQuery } from '../utils';

const ciQuery = baseQuerySchema
  .pick({ entity: true, entity_code: true, start_date: true, end_date: true })
  .extend({ temporal: z.enum(['monthly', 'yearly']).default('monthly') });

type CIQuery = z.infer<typeof ciQuery>;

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

  let query: CIQuery;
  try {
    query = parseQuery(req, ciQuery);
  } catch (error) {
    return NextResponse.json({ error: 'Invalid query parameters', status: 400 }, { status: 400 });
  }

  const params: Record<string, string | undefined> = {
    entity: query.entity,
    entity_code: query.entity_code,
    start_date: query.temporal === 'yearly' ? clampToYear(query.start_date) : query.start_date,
    end_date: query.temporal === 'yearly' ? clampToYear(query.end_date) : query.end_date,
  };

  try {
    const response = await fetchFromEmber(`/carbon-intensity/${query.temporal}`, params);
    if (response.status === 403 || response.status === 404 || !response.ok) {
      return handleUpstreamError(response);
    }

    const json = await response.json();
    const rows = Array.isArray(json?.data) ? json.data : [];
    const thin = rows
      .filter(
        (row: any) =>
          row && typeof row.date === 'string' && typeof row.emissions_intensity_gco2_per_kwh === 'number',
      )
      .map((row: any) => ({
        date: row.date,
        emissions_intensity_gco2_per_kwh: row.emissions_intensity_gco2_per_kwh as number,
      }));

    return NextResponse.json({ raw: json, thin }, { status: 200 });
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }
    return NextResponse.json({ error: (error as Error).message ?? 'Network error', status: 500 }, { status: 500 });
  }
}
