export type ColumnStats = {
  min: number;
  max: number;
  maxAbs: number;
};

const statsCache = new WeakMap<unknown[], Map<string | number | symbol, ColumnStats>>();

export function getColumnStats<Row extends Record<string, unknown>>(
  rows: Row[],
  key: keyof Row,
): ColumnStats {
  if (!statsCache.has(rows)) {
    statsCache.set(rows, new Map());
  }

  const cacheForRows = statsCache.get(rows)!;
  const cached = cacheForRows.get(key);
  if (cached) {
    return cached;
  }

  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let maxAbs = 0;

  for (const row of rows) {
    const value = Number(row[key]);
    if (!Number.isFinite(value)) {
      continue;
    }
    if (value < min) min = value;
    if (value > max) max = value;
    const abs = Math.abs(value);
    if (abs > maxAbs) maxAbs = abs;
  }

  if (min === Number.POSITIVE_INFINITY) {
    min = NaN;
    max = NaN;
    maxAbs = NaN;
  } else if (min === max) {
    // For flat distributions ensure full-width bars.
    maxAbs = Math.abs(max);
  }

  const stats: ColumnStats = { min, max, maxAbs };
  cacheForRows.set(key, stats);
  return stats;
}

export function invalidateColumnStats<Row extends Record<string, unknown>>(
  rows: Row[],
): void {
  statsCache.delete(rows);
}
