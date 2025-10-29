export async function GET() {
  const upstream = process.env.ANALYTICS_API_URL;
  if (upstream) {
    const url = `${upstream.replace(/\/$/, '')}/models/registry`;
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) return Response.json({ error: `Upstream ${res.status}` }, { status: 502 });
    const data = await res.json();
    return Response.json(data);
  }

  return Response.json({
    models: [
      { name: 'brms_ar', version: '0.6.2', metric: { mape: 6.7, rmse: 48.2 } },
      { name: 'ets_trend', version: '0.4.1', metric: { mape: 8.9, rmse: 62.5 } },
    ],
    updated_at: new Date().toISOString(),
  });
}

