import AppShell from '@/components/layout/AppShell';
import OverviewSection from '@/features/overview/OverviewSection';
import { DistrictDataProvider } from '@/stores/district-data';

export default function OverviewPage() {
  return (
    <AppShell>
      <DistrictDataProvider>
        <OverviewSection />
      </DistrictDataProvider>
    </AppShell>
  );
}
