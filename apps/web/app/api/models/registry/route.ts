import { NextResponse } from 'next/server';
import { RegistryRow } from '@/lib/types';

export const revalidate = 60;

async function fetchFromR(): Promise<RegistryRow[] | null> {
  const base = process.env.R_API_BASE?.replace(/\/$/, '');
  if (!base) return null;
  try {
    const response = await fetch(`${base}/models/registry`, { next: { revalidate } });
    if (!response.ok) {
      const message = await response.text();
      throw new Error(`Registry upstream error ${response.status}: ${message}`);
    }
    const payload = await response.json();
    const models = Array.isArray(payload) ? payload : Array.isArray(payload?.models) ? payload.models : [];
    return models as RegistryRow[];
  } catch (error) {
    console.error('[api/models/registry] upstream failure', error);
    return null;
  }
}

const STUB_REGISTRY: RegistryRow[] = [
  { version: 'brms_ar_v0.6.2', issued: '2025-10-28', mae: 3.9, mape: 4.2, drift: 'low' },
  { version: 'ets_v0.5.1', issued: '2025-09-15', mae: 4.5, mape: 5.1, drift: 'med' },
  { version: 'mlp_weather_v1.2.0', issued: '2025-08-12', mae: 5.2, mape: 6.2, drift: 'high' },
];

function sortRegistry(rows: RegistryRow[]): RegistryRow[] {
  return [...rows].sort((a, b) => (a.issued < b.issued ? 1 : a.issued > b.issued ? -1 : 0));
}

export async function GET() {
  const live = await fetchFromR();
  const rows = live && live.length ? live : STUB_REGISTRY;
  return NextResponse.json(sortRegistry(rows), { status: 200 });
}
