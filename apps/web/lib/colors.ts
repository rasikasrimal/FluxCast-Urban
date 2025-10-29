import { interpolateBlues } from 'd3-scale-chromatic';
import { scaleSequential } from 'd3-scale';

export function createEnergyScale(min: number, max: number) {
  const lower = Number.isFinite(min) ? min : 0;
  const upper = Number.isFinite(max) && max > lower ? max : lower + 1;
  return scaleSequential(interpolateBlues).domain([lower, upper]);
}

export function createColorStops(min: number, max: number, steps = 6): Array<[number, string]> {
  const scale = createEnergyScale(min, max);
  if (max === min) {
    const epsilon = Math.max(Math.abs(min) * 0.05, 0.25);
    return [
      [Number(min.toFixed(2)), scale(min)],
      [Number((min + epsilon).toFixed(2)), scale(min + epsilon)],
    ];
  }
  if (steps < 2) {
    return [[min, scale(min)]];
  }

  const increment = (max - min) / (steps - 1 || 1);
  return Array.from({ length: steps }, (_, index) => {
    const value = index === steps - 1 ? max : min + increment * index;
    return [Number(value.toFixed(2)), scale(value)];
  });
}

