import { setTimeout as sleep } from 'node:timers/promises';

type CkanResult<T> = {
  success: boolean;
  result?: T;
};

type Package = {
  id: string;
  title: string;
  resources?: Array<{
    id: string;
    format?: string;
    url?: string;
    name?: string;
  }>;
};

const DEFAULT_BASE = 'https://data.gov.lk';
const MAX_ATTEMPTS = 3;

function getBaseUrl() {
  return process.env.CKAN_BASE?.replace(/\/$/, '') ?? DEFAULT_BASE;
}

async function ckanFetch<T>(path: string, attempt = 1): Promise<T> {
  const base = getBaseUrl();
  try {
    const response = await fetch(`${base}${path}`, {
      headers: { accept: 'application/json' },
    });
    if (response.status >= 500 && attempt < MAX_ATTEMPTS) {
      await sleep(300 * attempt);
      return ckanFetch<T>(path, attempt + 1);
    }
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`CKAN error ${response.status}: ${text}`);
    }
    const payload = (await response.json()) as CkanResult<T>;
    if (!payload.success || !payload.result) {
      throw new Error('CKAN action returned no result');
    }
    return payload.result;
  } catch (error) {
    if (attempt < MAX_ATTEMPTS) {
      await sleep(300 * attempt);
      return ckanFetch<T>(path, attempt + 1);
    }
    throw error;
  }
}

export async function searchDatasets(query: string): Promise<Package[]> {
  try {
    const encoded = encodeURIComponent(query);
    const result = await ckanFetch<{ results: Package[] }>(`/api/3/action/package_search?q=${encoded}&rows=100`);
    return Array.isArray(result.results) ? result.results : [];
  } catch (error) {
    console.warn('[ckan] search failed', error);
    return [];
  }
}

export async function listResources(packageId: string): Promise<Package['resources']> {
  try {
    const encoded = encodeURIComponent(packageId);
    const result = await ckanFetch<Package>(`/api/3/action/package_show?id=${encoded}`);
    return Array.isArray(result.resources) ? result.resources : [];
  } catch (error) {
    console.warn('[ckan] listResources failed', error);
    return [];
  }
}
