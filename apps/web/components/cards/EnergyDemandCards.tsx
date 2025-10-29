import NowcastTicker from './NowcastTicker';
import { getEnergySnapshot } from '@/lib/energy';
import { formatDelta, formatMegawatts, formatTimestamp } from '@/lib/formats';

function StatCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: React.ReactNode;
  helper?: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <span className="text-2xl font-semibold tabular-nums text-slate-900">{value}</span>
      {helper ? <span className="text-xs text-slate-500">{helper}</span> : null}
    </div>
  );
}

export default async function EnergyDemandCards() {
  const snapshot = await getEnergySnapshot(12, 72);
  const deltaText = formatDelta(snapshot.deltaPct, { unit: '%', sign: true });

  return (
    <section aria-label="Energy demand overview" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-900">Metro Demand KPIs</h2>
        <p className="text-xs text-slate-500">Issued {formatTimestamp(snapshot.asOf)}</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="City Load Now"
          value={<NowcastTicker districtId={12} initialValue={snapshot.currentMW} />}
          helper="Realtime MW"
        />
        <StatCard label="Change vs 1h" value={deltaText} helper="Compared to previous hour" />
        <StatCard label="24h Peak" value={formatMegawatts(snapshot.peak24hMW)} />
        <StatCard label="24h Minimum" value={formatMegawatts(snapshot.min24hMW)} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Forecast +1h" value={formatMegawatts(snapshot.forecast.next1hMW)} />
        <StatCard label="Forecast +3h" value={formatMegawatts(snapshot.forecast.next3hMW)} />
        <StatCard label="Forecast +24h" value={formatMegawatts(snapshot.forecast.next24hMW)} />
      </div>
    </section>
  );
}
