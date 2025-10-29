import { createWriteStream } from 'node:fs';
import { access, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';

const RAW_ROOT = path.resolve(process.cwd(), '..', '..', 'data', 'raw', 'ckan');
const QUERY = 'electricity OR energy OR power';
const DEFAULT_BASE = 'https://data.gov.lk';

async function ensureDir(dir: string) {
  await mkdir(dir, { recursive: true });
}

async function fileExists(filePath: string) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function fetchJson<T>(pathOrUrl: string, attempt = 1): Promise<T> {
  const base = process.env.CKAN_BASE?.replace(/\/$/, '') ?? DEFAULT_BASE;
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${base}${pathOrUrl}`;
  try {
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`CKAN error ${response.status}: ${text}`);
    }
    const payload = (await response.json()) as { success?: boolean; result?: T };
    if (payload && typeof payload === 'object' && 'success' in payload) {
      if (!payload.success || !payload.result) {
        throw new Error('CKAN action returned no result');
      }
      return payload.result;
    }
    return payload as unknown as T;
  } catch (error) {
    if (attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
      return fetchJson<T>(pathOrUrl, attempt + 1);
    }
    throw error;
  }
}

async function downloadResource(resourceUrl: string, destination: string) {
  const response = await fetch(resourceUrl);
  if (!response.ok || !response.body) {
    const text = await response.text();
    throw new Error(`Failed to download resource: ${response.status} ${text}`);
  }
  await ensureDir(path.dirname(destination));
  await pipeline(Readable.fromWeb(response.body as unknown as globalThis.ReadableStream), createWriteStream(destination));
}

export async function runBackfillCkan() {
  console.log('[backfillCkan] starting dataset discovery');
  const result = await fetchJson<{ results: Array<{ id: string; title: string; resources?: Array<{ id: string; format?: string; url?: string }> }> }>(
    `/api/3/action/package_search?q=${encodeURIComponent(QUERY)}&rows=100`,
  );
  const datasets = result.results ?? [];

  for (const dataset of datasets) {
    const pkgId = dataset.id;
    console.log(`[backfillCkan] processing package ${pkgId}`);
    const pkg = await fetchJson<{ resources?: Array<{ id: string; format?: string; url?: string; name?: string }> }>(
      `/api/3/action/package_show?id=${encodeURIComponent(pkgId)}`,
    );
    const resources = pkg.resources ?? dataset.resources ?? [];
    for (const resource of resources) {
      const format = resource.format?.toLowerCase();
      if (!resource.url || (format && !['csv', 'text/csv'].includes(format))) {
        continue;
      }
      const targetDir = path.join(RAW_ROOT, pkgId);
      const filename = `${resource.id || Date.now().toString()}.csv`;
      const destination = path.join(targetDir, filename);
      if (await fileExists(destination)) {
        console.log(`[backfillCkan] skip existing ${destination}`);
        continue;
      }
      try {
        console.log(`[backfillCkan] downloading ${resource.url}`);
        await downloadResource(resource.url, destination);
      } catch (error) {
        console.error(`[backfillCkan] failed to download ${resource.url}`, error);
      }
    }
  }
  console.log('[backfillCkan] completed');
}
