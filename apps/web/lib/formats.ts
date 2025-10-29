export function formatMegawatts(value: number): string {
  return `${value.toFixed(1)} MW`;
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}
