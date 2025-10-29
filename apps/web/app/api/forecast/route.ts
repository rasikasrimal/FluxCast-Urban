import { NextRequest } from 'next/server';
import { fetchForecast } from '@/lib/forecast';

export const revalidate = 15;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const districtId = Number(searchParams.get('district_id') ?? '12');
  const horizon = Number(searchParams.get('horizon') ?? '72');

  try {
    const payload = await fetchForecast(districtId, horizon);
    return Response.json(payload, { status: 200 });
  } catch (error) {
    console.error('[api/forecast] failed', error);
    return Response.json({ error: 'Failed to load forecast' }, { status: 502 });
  }
}
