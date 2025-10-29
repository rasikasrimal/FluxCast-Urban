import { describe, expect, it } from 'vitest';
import {
  boundBuilder,
  formatCompactNumber,
  formatDelta,
  formatMegawatts,
  formatPercent,
  formatTimestamp,
  formatGWh,
  formatGW,
  formatMonthLabel,
  isoToLocalLabel,
  kwh,
  pct,
} from '../lib/formats';

describe('format helpers', () => {
  it('formats megawatts with one decimal', () => {
    expect(formatMegawatts(42.123)).toBe('42.1 MW');
  });

  it('formats percent values', () => {
    expect(formatPercent(12.34)).toBe('12.3%');
  });

  it('formats deltas with units', () => {
    expect(formatDelta(5.2, { unit: 'MW' })).toBe('+5.2 MW');
    expect(formatDelta(-3.5, { unit: '%', sign: true })).toBe('−3.5%');
  });

  it('formats energy in gigawatt-hours', () => {
    expect(formatGWh(12.345)).toBe('12.3 GWh');
  });

  it('formats capacity in gigawatts', () => {
    expect(formatGW(1.234)).toBe('1.23 GW');
  });

  it('formats month labels from YYYY-MM', () => {
    expect(formatMonthLabel('2025-03')).toBe('Mar 2025');
  });

  it('formats compact numbers', () => {
    expect(formatCompactNumber(12034)).toBe('12,034');
  });

  it('formats timestamps consistently', () => {
    expect(formatTimestamp('2025-01-02T10:30:00Z')).toMatch(/Jan/);
  });

  it('provides convenience helpers for energy and percent labels', () => {
    expect(kwh(12.345)).toBe('12.3 kWh');
    expect(pct(4.5)).toBe('4.5%');
    expect(isoToLocalLabel('2025-01-02T10:30:00Z')).toMatch(/Jan/);
  });

  it('builds symmetric bounds when vendor data is missing', () => {
    const bounds = boundBuilder(100, 0.1);
    expect(bounds.lo).toBe(90);
    expect(bounds.hi).toBe(110);
  });
});
