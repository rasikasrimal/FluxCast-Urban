import { NextRequest } from 'next/server';
import { fetchForecast } from '@/lib/forecast';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const districtId = searchParams.get('district_id') ?? 'metro-core';
  const horizon = Math.max(1, Math.min(168, parseInt(searchParams.get('horizon') ?? '24', 10)));

  try {
    const payload = await fetchForecast(districtId, horizon);
    return Response.json(payload);
  } catch (e: any) {
    return Response.json({ error: e?.message ?? 'fetch failed' }, { status: 502 });
  }
}
