import { ForecastResponse, RegistryRow, ScenarioRequest, ScenarioResponse } from './types';

const DEFAULT_BASE_URL = 'http://localhost:3000';

function resolveBaseUrl() {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
  }

  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return DEFAULT_BASE_URL;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const base = resolveBaseUrl();
  const url = path.startsWith('http') ? path : `${base}${path}`;

  const response = await fetch(url, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Request failed: ${response.status} ${text}`);
  }

  return (await response.json()) as T;
}

export async function fetchForecast(districtId: number, horizon: number): Promise<ForecastResponse> {
  const params = new URLSearchParams({
    district_id: String(districtId),
    horizon: String(horizon),
  });
  return apiFetch<ForecastResponse>(`/api/forecast?${params.toString()}`);
}

export async function runScenario(payload: ScenarioRequest): Promise<ScenarioResponse> {
  return apiFetch<ScenarioResponse>('/api/scenario', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchRegistry(): Promise<RegistryRow[]> {
  const response = await apiFetch<RegistryRow[] | { models: RegistryRow[] }>('/api/models/registry');
  if (Array.isArray(response)) {
    return response;
  }
  if ('models' in response && Array.isArray(response.models)) {
    return response.models;
  }
  return [];
}

export async function fetchHealth(): Promise<{ status: string }> {
  return apiFetch<{ status: string }>('/api/health');
}
