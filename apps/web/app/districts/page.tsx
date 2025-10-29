import AppShell from '@/components/layout/AppShell';
import DistrictsExplorer from '@/features/districts/DistrictsExplorer';
import { DistrictDataProvider } from '@/stores/district-data';

export default function DistrictsPage() {
  return (
    <AppShell>
      <DistrictDataProvider>
        <section className="flex flex-col gap-4">
          <header className="flex flex-col gap-1">
            <h1 className="text-lg font-semibold text-slate-900">District explorer</h1>
            <p className="text-xs text-slate-500">Visualise Sri Lanka&apos;s administrative districts with synthetic energy demand estimates.</p>
          </header>
          <DistrictsExplorer />
        </section>
      </DistrictDataProvider>
    </AppShell>
  );
}
