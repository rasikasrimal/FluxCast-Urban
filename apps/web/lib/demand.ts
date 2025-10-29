import type { EmberDemandPoint, ForecastPoint } from './types';

function monthHours(isoMonth: string): number {
  const [yearStr, monthStr] = isoMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (Number.isNaN(year) || Number.isNaN(month)) {
    return 720;
  }
  const days = new Date(year, month, 0).getDate();
  return days * 24;
}

export function resampleDemandToHourly(
  series: EmberDemandPoint[],
  hours: number,
  range?: { min?: number; max?: number },
): ForecastPoint[] {
  if (!series.length) return [];
  const sorted = [...series].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const latest = sorted.at(-1)!;
  const previous = sorted.at(-2) ?? latest;
  const hoursInMonth = monthHours(latest.date);
  const latestMw = (latest.demand_twh * 1_000_000) / hoursInMonth;
  const previousMw = (previous.demand_twh * 1_000_000) / hoursInMonth;
  const slope = (latestMw - previousMw) / Math.max(hoursInMonth, 1);
  const rangeMin = typeof range?.min === 'number' ? (range.min * 1_000_000) / hoursInMonth : undefined;
  const rangeMax = typeof range?.max === 'number' ? (range.max * 1_000_000) / hoursInMonth : undefined;
  const start = new Date();

  const points: ForecastPoint[] = [];
  for (let i = 0; i < hours; i += 1) {
    const diurnal = Math.sin(((i % 24) / 24) * Math.PI * 2) * latestMw * 0.08;
    const trend = slope * i;
    const mean = Math.max(0, latestMw + diurnal + trend);
    const lo80 = Math.max(rangeMin ?? mean * 0.85, mean * 0.9);
    const hi80 = Math.min(rangeMax ?? mean * 1.15, mean * 1.1);
    const lo95 = Math.max(rangeMin ?? mean * 0.75, mean * 0.85);
    const hi95 = Math.min(rangeMax ?? mean * 1.25, mean * 1.15);
    const timestamp = new Date(start.getTime() + i * 3600_000).toISOString();
    points.push({
      t: timestamp,
      mean: Number(mean.toFixed(2)),
      lo80: Number(lo80.toFixed(2)),
      hi80: Number(hi80.toFixed(2)),
      lo95: Number(lo95.toFixed(2)),
      hi95: Number(hi95.toFixed(2)),
    });
  }
  return points;
}
