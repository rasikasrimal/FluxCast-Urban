const numberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const megawattFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const percentFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatMegawatts(value: number): string {
  return `${megawattFormatter.format(value)} MW`;
}

export function formatCompactNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatPercent(value: number): string {
  return percentFormatter.format(value / 100);
}

export function formatDelta(value: number, options: { unit?: 'MW' | '%'; sign?: boolean } = {}): string {
  const { unit, sign = true } = options;
  const prefix = sign ? (value > 0 ? '+' : value < 0 ? '−' : '') : '';
  const abs = Math.abs(value);
  const formatted = unit === '%' ? formatPercent(abs) : unit === 'MW' ? formatMegawatts(abs).replace(' MW', '') : numberFormatter.format(abs);
  return `${prefix}${formatted}${unit && unit !== '%' ? ` ${unit}` : unit === '%' ? '' : ''}`.trim();
}

export function formatTimestamp(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
