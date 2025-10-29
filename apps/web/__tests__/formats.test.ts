import { describe, expect, it } from 'vitest';
import { formatCompactNumber, formatDelta, formatMegawatts, formatPercent, formatTimestamp } from '../lib/formats';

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

  it('formats compact numbers', () => {
    expect(formatCompactNumber(12034)).toBe('12,034');
  });

  it('formats timestamps consistently', () => {
    expect(formatTimestamp('2025-01-02T10:30:00Z')).toMatch(/Jan/);
  });
});
