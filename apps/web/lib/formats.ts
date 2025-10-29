const mwFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const compactFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const kwhFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const gwhFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const twhFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const gwFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const tzOptions: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
};

export function isoToLocalLabel(iso: string | Date, locale = 'en-US'): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString(locale, tzOptions);
}

export function kwh(value: number, options: { suffix?: string } = {}): string {
  const formatted = kwhFormatter.format(value);
  const suffix = options.suffix ?? 'kWh';
  return `${formatted} ${suffix}`.trim();
}

export function formatGWh(value: number): string {
  return `${gwhFormatter.format(value)} GWh`;
}

export function formatTWh(value: number): string {
  return `${twhFormatter.format(value)} TWh`;
}

export function formatGW(value: number): string {
  return `${gwFormatter.format(value)} GW`;
}

export function pct(value: number, options: { signed?: boolean } = {}): string {
  const { signed = false } = options;
  const sign = signed && value > 0 ? '+' : '';
  return `${sign}${percentFormatter.format(value / 100)}`;
}

export function boundBuilder(mean: number, spreadRatio: number): { lo: number; hi: number } {
  const ratio = Math.abs(spreadRatio);
  const delta = Math.abs(mean) * ratio;
  const lo = Number((mean - delta).toFixed(1));
  const hi = Number((mean + delta).toFixed(1));
  return { lo, hi };
}

export function formatMegawatts(value: number): string {
  return `${mwFormatter.format(value)} MW`;
}

export function formatCompactNumber(value: number): string {
  return compactFormatter.format(value);
}

export function formatPercent(value: number): string {
  return pct(value);
}

export function formatDelta(value: number, options: { unit?: 'MW' | '%'; sign?: boolean } = {}): string {
  const { unit, sign = true } = options;
  const prefix = sign ? (value > 0 ? '+' : value < 0 ? '−' : '') : '';
  const abs = Math.abs(value);
  let formatted: string;
  if (unit === '%') {
    formatted = percentFormatter.format(abs / 100);
  } else if (unit === 'MW') {
    formatted = mwFormatter.format(abs);
  } else {
    formatted = compactFormatter.format(abs);
  }
  const suffix = unit && unit !== '%' ? ` ${unit}` : unit === '%' ? '' : '';
  return `${prefix}${formatted}${suffix}`.trim();
}

export function formatTimestamp(value: string | Date): string {
  return isoToLocalLabel(value);
}

export function formatMonthLabel(input: string): string {
  const [year, month] = input.split('-');
  const monthIndex = Number(month ?? '1');
  if (!year || Number.isNaN(monthIndex)) {
    return input;
  }
  const date = new Date(Number(year), Math.max(0, monthIndex - 1), 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}
