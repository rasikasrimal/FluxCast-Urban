import { getEnergySnapshot } from '@/lib/energy';

function Stat({ label, value, unit, trend }: { label: string; value: string | number; unit?: string; trend?: 'up' | 'down'; }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-sm text-slate-600">{label}</div>
      <div className="mt-1 flex items-baseline gap-2">
        <div className="text-2xl font-semibold text-slate-900">{value}</div>
        {unit ? <div className="text-sm text-slate-500">{unit}</div> : null}
        {trend === 'up' && (
          <span className="ml-auto text-xs font-medium text-emerald-600">▲</span>
        )}
        {trend === 'down' && (
          <span className="ml-auto text-xs font-medium text-rose-600">▼</span>
        )}
      </div>
    </div>
  );
}

export default async function EnergyDemandCards() {
  const snapshot = await getEnergySnapshot();
  const deltaTrend = snapshot.deltaPct > 0 ? 'up' : snapshot.deltaPct < 0 ? 'down' : undefined;

  return (
    <section aria-label="Energy demand overview" className="mt-6">
      <div className="text-sm text-slate-500">As of {new Date(snapshot.asOf).toLocaleString()}</div>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Current Demand" value={snapshot.currentMW.toLocaleString()} unit="MW" trend={deltaTrend} />
        <Stat label="Change (1h)" value={`${snapshot.deltaPct.toFixed(1)}%`} />
        <Stat label="24h Peak" value={snapshot.peak24hMW.toLocaleString()} unit="MW" />
        <Stat label="24h Minimum" value={snapshot.min24hMW.toLocaleString()} unit="MW" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Forecast +1h" value={snapshot.forecast.next1hMW.toLocaleString()} unit="MW" />
        <Stat label="Forecast +3h" value={snapshot.forecast.next3hMW.toLocaleString()} unit="MW" />
        <Stat label="Forecast +24h" value={snapshot.forecast.next24hMW.toLocaleString()} unit="MW" />
      </div>
    </section>
  );
}

