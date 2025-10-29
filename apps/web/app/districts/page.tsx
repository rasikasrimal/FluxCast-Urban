import AppShell from '@/components/layout/AppShell';
import DistrictMap from '@/components/maps/DistrictMap';

export default function DistrictsPage() {
  return (
    <AppShell>
      <section className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-lg font-semibold text-slate-900">District explorer</h1>
          <p className="text-xs text-slate-500">Select a district to inspect operational KPIs and historical load trends.</p>
        </header>
        <DistrictMap
          className="h-[420px]"
          fallback={<span className="text-sm text-slate-500">Configure NEXT_PUBLIC_MAPBOX_TOKEN to enable district mapping.</span>}
        />
      </section>
    </AppShell>
  );
}
