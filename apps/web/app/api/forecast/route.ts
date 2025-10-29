import { NextRequest, NextResponse } from 'next/server';
import { fetchForecast } from '@/lib/forecast';

export const revalidate = 15;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const districtId = Number.parseInt(searchParams.get('district_id') ?? '0', 10);
  const horizon = Number.parseInt(searchParams.get('horizon') ?? '72', 10);

  try {
    const payload = await fetchForecast(Number.isNaN(districtId) ? 0 : districtId, Number.isNaN(horizon) ? 72 : horizon);
    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error('[api/forecast] failed', error);
    return NextResponse.json({ error: 'Failed to load forecast' }, { status: 502 });
  }
}
