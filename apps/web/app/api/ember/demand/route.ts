import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchFromEmber, handleUpstreamError, parseQuery, baseQuerySchema } from '../utils';

const demandQuery = baseQuerySchema.extend({
  include_all_dates_value_range: z.string().default('true'),
  temporal: z.enum(['monthly', 'yearly']).default('monthly'),
});

type DemandQuery = z.infer<typeof demandQuery>;

function parseRangeCandidate(candidate: unknown): { min?: number; max?: number } | undefined {
  if (!candidate) return undefined;
  if (typeof candidate === 'string') {
    const range: { min?: number; max?: number } = {};
    candidate.split(',').forEach((part) => {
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
    start_date: query.temporal === 'yearly' ? clampToYear(query.start_date) : query.start_date,
    end_date: query.temporal === 'yearly' ? clampToYear(query.end_date) : query.end_date,
    is_aggregate_entity: query.is_aggregate_entity,
    include_all_dates_value_range: query.include_all_dates_value_range,
  };

  try {
    const response = await fetchFromEmber(`/electricity-demand/${query.temporal}`, params);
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
        demand_mwh_per_capita:
          typeof row.demand_mwh_per_capita === 'number' ? (row.demand_mwh_per_capita as number) : undefined,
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
