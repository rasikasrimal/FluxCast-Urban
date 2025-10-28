import { describe, expect, it } from 'vitest';
import { formatMegawatts, formatPercent } from '../lib/formats';

describe('format helpers', () => {
  it('formats megawatts', () => {
    expect(formatMegawatts(42.123)).toBe('42.1 MW');
  });

  it('formats percent', () => {
    expect(formatPercent(0.1234)).toBe('12.3%');
  });
});
