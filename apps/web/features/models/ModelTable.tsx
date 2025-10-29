import { fetchRegistry } from '@/lib/api-client';
import { formatPercent } from '@/lib/formats';
import type { RegistryRow } from '@/lib/types';

function driftClass(drift: RegistryRow['drift']) {
  switch (drift) {
    case 'low':
      return 'bg-emerald-100 text-emerald-700';
    case 'med':
      return 'bg-amber-100 text-amber-700';
    case 'high':
      return 'bg-rose-100 text-rose-700';
    default:
      return 'bg-slate-100 text-slate-600';
  }
}

export default async function ModelTable() {
  const rows = await fetchRegistry();
  const sorted = [...rows].sort((a, b) => new Date(b.issued).getTime() - new Date(a.issued).getTime());

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold text-slate-900">Model registry</h1>
        <p className="text-xs text-slate-500">Latest analytic model performance indicators.</p>
      </header>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-2">Version</th>
              <th scope="col" className="px-4 py-2">Issued</th>
              <th scope="col" className="px-4 py-2">MAE</th>
              <th scope="col" className="px-4 py-2">MAPE</th>
              <th scope="col" className="px-4 py-2">Drift</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.version} className="border-t border-slate-200">
                <td className="px-4 py-2 font-medium text-slate-900">{row.version}</td>
                <td className="px-4 py-2 text-slate-600">{row.issued}</td>
                <td className="px-4 py-2 tabular-nums text-slate-700">{row.mae.toFixed(1)}</td>
                <td className="px-4 py-2 tabular-nums text-slate-700">{formatPercent(row.mape)}</td>
                <td className="px-4 py-2">
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${driftClass(row.drift)}`}>{row.drift}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
