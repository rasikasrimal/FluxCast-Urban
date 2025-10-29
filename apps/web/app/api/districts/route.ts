import { NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

let cachedData: string | null = null;

async function readDistrictsFile() {
  if (cachedData) {
    return cachedData;
  }
  const filePath = path.join(process.cwd(), 'public', 'data', 'lka_districts.geojson');
  cachedData = await readFile(filePath, 'utf-8');
  return cachedData;
}

export async function GET() {
  try {
    const file = await readDistrictsFile();
    const json = JSON.parse(file);
    return NextResponse.json(json);
  } catch (error) {
    console.error('Failed to load district geojson', error);
    return NextResponse.json({ error: 'Unable to load district data' }, { status: 500 });
  }
}
