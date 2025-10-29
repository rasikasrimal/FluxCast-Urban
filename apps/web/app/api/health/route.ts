import { NextResponse } from 'next/server';
import { getLatestCarbonIntensityLK } from '@/lib/electricitymaps';
import { fetchWeather, seedDistrictCoords } from '@/lib/weather';

export async function GET() {
  const deps: Record<string, 'ok' | 'error' | 'skipped'> = {
    electricitymaps: 'skipped',
    openweathermap: 'skipped',
    rService: 'skipped',
  };

  if (process.env.ELECTRICITYMAPS_TOKEN) {
    try {
      await getLatestCarbonIntensityLK();
      deps.electricitymaps = 'ok';
    } catch (error) {
      console.error('[health] electricity maps check failed', error);
      deps.electricitymaps = 'error';
    }
  }

  if (process.env.OWM_API_KEY) {
    try {
      const primary = seedDistrictCoords[0];
      await fetchWeather(primary.lat, primary.lon);
      deps.openweathermap = 'ok';
    } catch (error) {
      console.error('[health] openweathermap check failed', error);
      deps.openweathermap = 'error';
    }
  }

  const rBase = process.env.R_API_BASE?.replace(/\/$/, '');
  if (rBase) {
    try {
      const response = await fetch(`${rBase}/health`);
      deps.rService = response.ok ? 'ok' : 'error';
    } catch (error) {
      console.error('[health] r service check failed', error);
      deps.rService = 'error';
    }
  }

  const status = Object.values(deps).some((value) => value === 'error') ? 'degraded' : 'ok';

  return NextResponse.json({ status, deps }, { status: status === 'ok' ? 200 : 207 });
}
