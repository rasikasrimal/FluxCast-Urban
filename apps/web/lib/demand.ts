import type { EmberDemandPoint, ForecastPoint } from './types';

function monthHours(dateString: string): number {
  const [year, month] = dateString.split('-');
  const parsedYear = Number(year);
  const parsedMonth = Number(month);
  if (Number.isNaN(parsedYear) || Number.isNaN(parsedMonth)) {
    return 720; // fallback
  }
  const days = new Date(parsedYear, parsedMonth, 0).getDate();
  return days * 24;
}

function toAverageMw(point: EmberDemandPoint | undefined): number {
  if (!point) return 0;
  const hours = monthHours(point.date.slice(0, 7));
  return (point.demand_twh * 1_000_000) / hours;
}

export function resampleDemandToHourly(
  series: EmberDemandPoint[],
  hours: number,
): ForecastPoint[] {
  if (!Array.isArray(series) || series.length === 0 || hours <= 0) {
    return [];
  }

  const sorted = [...series].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const latest = sorted.at(-1)!;
  const previous = sorted.at(-2) ?? latest;

  const currentMw = toAverageMw(latest);
  const previousMw = toAverageMw(previous) || currentMw;
  const slope = (currentMw - previousMw) / Math.max(monthHours(latest.date.slice(0, 7)), 1);

  const start = new Date();
  const points: ForecastPoint[] = [];

  for (let index = 0; index < hours; index += 1) {
    const timestamp = new Date(start.getTime() + index * 3600 * 1000);
    const diurnal = Math.sin(((index % 24) / 24) * Math.PI * 2) * currentMw * 0.08;
    const trend = slope * index;
    const mean = Math.max(0, currentMw + diurnal + trend);
    const lo80 = mean * 0.92;
    const hi80 = mean * 1.08;
    const lo95 = mean * 0.85;
    const hi95 = mean * 1.15;

    points.push({
      t: timestamp.toISOString(),
      mean: Number(mean.toFixed(2)),
      lo80: Number(lo80.toFixed(2)),
      hi80: Number(hi80.toFixed(2)),
      lo95: Number(lo95.toFixed(2)),
      hi95: Number(hi95.toFixed(2)),
    });
  }

  return points;
}
