import { RegistryRow } from '@/lib/types';

export const revalidate = 60;

export async function GET() {
  const upstream = process.env.ANALYTICS_API_URL?.replace(/\/$/, '');

  if (upstream) {
    try {
      const response = await fetch(`${upstream}/models/registry`, { next: { revalidate } });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(`Upstream error ${response.status}: ${message}`);
      }
      const data = (await response.json()) as RegistryRow[];
      return Response.json(data, { status: 200 });
    } catch (error) {
      console.error('[api/models/registry] failed', error);
      return Response.json({ error: 'Failed to load registry' }, { status: 502 });
    }
  }

  const stub: RegistryRow[] = [
    { version: 'brms_ar_v0.6.2', issued: '2025-10-28', mae: 3.9, mape: 4.2, drift: 'low' },
    { version: 'ets_v0.5.1', issued: '2025-09-15', mae: 4.5, mape: 5.1, drift: 'med' },
    { version: 'mlp_weather_v1.2.0', issued: '2025-08-12', mae: 5.2, mape: 6.2, drift: 'high' },
  ];

  return Response.json(stub, { status: 200 });
}
