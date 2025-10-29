export type ForecastPoint = {
  t: string;
  mean: number;
  lo80?: number;
  hi80?: number;
  lo95?: number;
  hi95?: number;
};

export type ForecastResponse = {
  district_id: string | number;
  issued_at: string;
  horizon: number;
  points: ForecastPoint[];
  model_version: string;
};

export async function fetchForecast(districtId: string | number, horizon: number): Promise<ForecastResponse> {
  const upstream = process.env.ANALYTICS_API_URL;
  if (upstream) {
    const qs = new URLSearchParams({ district_id: String(districtId), horizon: String(horizon) });
    const url = `${upstream.replace(/\/$/, '')}/forecast?${qs.toString()}`;
    const res = await fetch(url, { next: { revalidate: 15 } });
    if (!res.ok) throw new Error(`Upstream ${res.status}`);
    return (await res.json()) as ForecastResponse;
  }

  const now = new Date();
  const base = 1800;
  const amp = 220;
  const points: ForecastPoint[] = [];
  for (let i = 0; i <= horizon; i++) {
    const t = new Date(now.getTime() + i * 60 * 60 * 1000);
    const cycle = Math.sin(((2 * Math.PI) / 24) * (i + now.getHours()));
    const mean = Math.round(base + amp * cycle + (Math.random() - 0.5) * 30);
    const lo80 = Math.round(mean * 0.96);
    const hi80 = Math.round(mean * 1.04);
    const lo95 = Math.round(mean * 0.93);
    const hi95 = Math.round(mean * 1.07);
    points.push({ t: t.toISOString(), mean, lo80, hi80, lo95, hi95 });
  }

  return {
    district_id: districtId,
    issued_at: now.toISOString(),
    horizon,
    points,
    model_version: 'stub_v0.1.0',
  };
}

