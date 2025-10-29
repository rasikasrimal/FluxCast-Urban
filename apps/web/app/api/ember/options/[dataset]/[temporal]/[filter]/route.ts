import { NextRequest, NextResponse } from 'next/server';
import { fetchFromEmber, handleUpstreamError } from '../../../../utils';

type RouteParams = {
  params: { dataset: string; temporal: string; filter: string };
};

function extractOptions(raw: unknown): string[] {
  if (!raw || typeof raw !== 'object') return [];
  const data = (raw as Record<string, unknown>).data;
  if (Array.isArray(data)) {
    return data
      .map((item) => {
        if (!item || typeof item !== 'object') return undefined;
        const value = (item as Record<string, unknown>).value;
        if (typeof value === 'string') return value;
        if (typeof value === 'number') return String(value);
        return undefined;
      })
      .filter((value): value is string => typeof value === 'string');
  }
  if (Array.isArray((raw as Record<string, unknown>).options)) {
    return ((raw as Record<string, unknown>).options as unknown[])
      .map((value) => (typeof value === 'string' ? value : undefined))
      .filter((value): value is string => typeof value === 'string');
  }
  return [];
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  const key = process.env.EMBER_API_KEY;
  if (!key) {
    return NextResponse.json({ error: 'Missing EMBER_API_KEY', status: 500 }, { status: 500 });
  }

  const dataset = params.dataset;
  const temporal = params.temporal;
  const filter = params.filter;

  if (!dataset || !temporal || !filter) {
    return NextResponse.json({ error: 'Missing options path parameters', status: 400 }, { status: 400 });
  }

  const searchParams = Object.fromEntries(new URL(req.url).searchParams.entries());

  try {
    const response = await fetchFromEmber(`/options/${dataset}/${temporal}/${filter}`, searchParams);
    if (response.status === 403 || response.status === 404 || !response.ok) {
      return handleUpstreamError(response);
    }

    const json = await response.json();
    const options = extractOptions(json);

    return NextResponse.json({ raw: json, options }, { status: 200 });
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }
    return NextResponse.json({ error: (error as Error).message ?? 'Network error', status: 500 }, { status: 500 });
  }
}
