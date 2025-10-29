import { writeFile, access, mkdir } from 'node:fs/promises';
import path from 'node:path';

const RAW_ROOT = path.resolve(process.cwd(), '..', '..', 'data', 'raw', 'weather');

const DISTRICTS = [
  { id: 0, name: 'Colombo', lat: 6.9271, lon: 79.8612 },
  { id: 1, name: 'Kandy', lat: 7.2906, lon: 80.6337 },
  { id: 2, name: 'Galle', lat: 6.0535, lon: 80.221 },
  { id: 3, name: 'Jaffna', lat: 9.6615, lon: 80.0255 },
];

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

async function fetchWeather(lat: number, lon: number, attempt = 1): Promise<unknown> {
  const apiKey = process.env.OWM_API_KEY;
  if (!apiKey) {
    throw new Error('Missing OWM_API_KEY');
  }
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    units: 'metric',
    exclude: 'minutely',
    appid: apiKey,
  });
  const response = await fetch(`https://api.openweathermap.org/data/3.0/onecall?${params.toString()}`);
  if (!response.ok) {
    if (response.status >= 500 && attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
      return fetchWeather(lat, lon, attempt + 1);
    }
    const text = await response.text();
    throw new Error(`OWM error ${response.status}: ${text}`);
  }
  return response.json();
}

export async function runPullWeather() {
  if (!process.env.OWM_API_KEY) {
    console.warn('[pullWeather] skipping, OWM_API_KEY missing');
    return;
  }
  const now = new Date();
  const hour = now.toISOString().slice(0, 13);
  for (const district of DISTRICTS) {
    const dir = path.join(RAW_ROOT, `${district.id}-${district.name.toLowerCase()}`);
    const filePath = path.join(dir, `${hour}.json`);
    if (await exists(filePath)) {
      console.log(`[pullWeather] snapshot already exists for ${district.name} ${hour}`);
      continue;
    }
    try {
      const payload = await fetchWeather(district.lat, district.lon);
      await ensureDir(dir);
      await writeFile(
        filePath,
        JSON.stringify({ fetched_at: now.toISOString(), district, payload }, null, 2),
        'utf8',
      );
      console.log(`[pullWeather] wrote snapshot ${filePath}`);
    } catch (error) {
      console.error(`[pullWeather] failed for ${district.name}`, error);
    }
  }
}
