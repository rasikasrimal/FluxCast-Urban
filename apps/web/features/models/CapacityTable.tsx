import { getCapacity } from '@/lib/ember';
import { formatGW, formatDelta, formatMonthLabel } from '@/lib/formats';
import type { EmberCapacityPoint } from '@/lib/types';

function groupBySeries(rows: EmberCapacityPoint[]): Map<string, EmberCapacityPoint[]> {
  const map = new Map<string, EmberCapacityPoint[]>();
  rows.forEach((row) => {
    map.set(row.series, [...(map.get(row.series) ?? []), row]);
  });
  return map;
}

function findPreviousYear(point: EmberCapacityPoint, history: EmberCapacityPoint[]): EmberCapacityPoint | undefined {
  const [year, month] = point.date.split('-');
  if (!year || !month) return undefined;
  const target = `${Number(year) - 1}-${month}`;
  return history.find((entry) => entry.date === target);
}

function trendClass(delta: number): string {
  if (delta > 0.05) return 'bg-emerald-100 text-emerald-700';
  if (delta < -0.05) return 'bg-rose-100 text-rose-700';
  return 'bg-amber-100 text-amber-700';
}

export default async function CapacityTable() {
  const payload = await getCapacity({ is_aggregate_series: 'false' });
  const rows = payload.thin ?? [];
  const grouped = groupBySeries(rows);

  const latestRows = Array.from(grouped.entries()).map(([series, history]) => {
    const sorted = [...history].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const latest = sorted.at(-1);
    if (!latest) return null;
    const previous = findPreviousYear(latest, sorted);
    const yoyDelta = previous ? latest.capacity_gw - previous.capacity_gw : undefined;
    const yoyPercent = previous && previous.capacity_gw !== 0 ? (yoyDelta! / previous.capacity_gw) * 100 : undefined;
    return { series, latest, yoyDelta, yoyPercent };
  });

  const filtered = latestRows.filter((entry): entry is NonNullable<typeof entry> => Boolean(entry?.latest));
  const sorted = filtered.sort((a, b) => (a.latest.date < b.latest.date ? 1 : -1));

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold text-slate-900">Installed capacity</h1>
        <p className="text-xs text-slate-500">Latest Ember capacity split with year-over-year context.</p>
      </header>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-2">Series</th>
              <th scope="col" className="px-4 py-2">Latest month</th>
              <th scope="col" className="px-4 py-2">Capacity</th>
              <th scope="col" className="px-4 py-2">YoY change</th>
              <th scope="col" className="px-4 py-2">Trend</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ series, latest, yoyDelta, yoyPercent }) => {
              const deltaText = yoyDelta !== undefined ? formatDelta(yoyDelta * 1000, { unit: 'MW', sign: true }) : '–';
              const pctText = yoyPercent !== undefined ? formatDelta(yoyPercent, { unit: '%', sign: true }) : '–';
              const pillClass = trendClass(yoyDelta ?? 0);
              return (
                <tr key={series} className="border-t border-slate-200">
                  <td className="px-4 py-2 font-medium text-slate-900">{series}</td>
                  <td className="px-4 py-2 text-slate-600">{formatMonthLabel(latest.date)}</td>
                  <td className="px-4 py-2 tabular-nums text-slate-700">{formatGW(latest.capacity_gw)}</td>
                  <td className="px-4 py-2 tabular-nums text-slate-700">{deltaText} ({pctText})</td>
                  <td className="px-4 py-2">
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${pillClass}`}>
                      {yoyDelta !== undefined ? (yoyDelta > 0.05 ? 'growth' : yoyDelta < -0.05 ? 'decline' : 'flat') : 'n/a'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
