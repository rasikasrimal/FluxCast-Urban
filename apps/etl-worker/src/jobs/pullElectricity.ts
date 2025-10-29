import { writeFile, access, mkdir } from 'node:fs/promises';
import path from 'node:path';

const RAW_ROOT = path.resolve(process.cwd(), '..', '..', 'data', 'raw', 'electricitymaps');
const DEFAULT_BASE = 'https://api.electricitymap.org/v3';

async function ensureDir(dir: string) {
  await mkdir(dir, { recursive: true });
}

async function exists(filePath: string) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function request<T>(pathOrUrl: string, attempt = 1): Promise<T> {
  const base = process.env.ELECTRICITYMAPS_BASE?.replace(/\/$/, '') ?? DEFAULT_BASE;
  const token = process.env.ELECTRICITYMAPS_TOKEN;
  if (!token) {
    throw new Error('Missing ELECTRICITYMAPS_TOKEN');
  }
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${base}${pathOrUrl}`;
  const response = await fetch(url, { headers: { 'auth-token': token, accept: 'application/json' } });
  if (response.status === 429 || response.status >= 500) {
    if (attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, 200 * 2 ** (attempt - 1)));
      return request<T>(pathOrUrl, attempt + 1);
    }
    throw new Error(`Electricity Maps error ${response.status}`);
  }
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Electricity Maps error ${response.status}: ${text}`);
  }
  return (await response.json()) as T;
}

export async function runPullElectricity() {
  if (!process.env.ELECTRICITYMAPS_TOKEN) {
    console.warn('[pullElectricity] skipping, ELECTRICITYMAPS_TOKEN missing');
    return;
  }
  const now = new Date();
  const from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const history = await request<unknown>(
    `/carbon-intensity/history?zone=LK&start=${from.toISOString()}&end=${now.toISOString()}`,
  );

  const day = now.toISOString().slice(0, 10);
  const hour = now.toISOString().slice(0, 13);
  const dir = path.join(RAW_ROOT, day);
  const filePath = path.join(dir, `${hour}.json`);
  if (await exists(filePath)) {
    console.log(`[pullElectricity] snapshot already exists for ${hour}`);
    return;
  }
  await ensureDir(dir);
  await writeFile(
    filePath,
    JSON.stringify({ fetched_at: now.toISOString(), from: from.toISOString(), history }, null, 2),
    'utf8',
  );
  console.log(`[pullElectricity] wrote snapshot ${filePath}`);
}
