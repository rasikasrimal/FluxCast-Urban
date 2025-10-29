import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchForecast } from '@/lib/forecast';

const querySchema = z.object({
  entity: z.string().optional(),
  entity_code: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  horizon: z
    .string()
    .regex(/^\d+$/)
    .optional(),
});

export async function GET(req: NextRequest) {
  const raw = Object.fromEntries(new URL(req.url).searchParams.entries());
  const parsed = querySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid query parameters', status: 400 }, { status: 400 });
  }

  const { horizon, ...rest } = parsed.data;

  try {
    const payload = await fetchForecast({
      ...rest,
      horizon: typeof horizon === 'string' ? Number(horizon) : undefined,
    });
    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch forecast';
    return NextResponse.json({ error: message, status: 500 }, { status: 500 });
  }
}

