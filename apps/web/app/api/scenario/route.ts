import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  const upstream = process.env.ANALYTICS_API_URL;
  const body = await req.json().catch(() => ({}));
  if (upstream) {
    const res = await fetch(`${upstream.replace(/\/$/, '')}/scenario`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return Response.json({ error: `Upstream ${res.status}` }, { status: 502 });
    const data = await res.json();
    return Response.json(data);
  }

  // Echo stub
  return Response.json({
    scenario_id: 'stub-' + Math.random().toString(36).slice(2, 8),
    received: body,
    status: 'queued',
    eta_seconds: 5,
  });
}

