import { AppShell } from '@/components/layout/AppShell';
import OverviewSection from '@/features/overview/OverviewSection';
import { fetchGeoBoundaries } from '@/lib/geojson';

export default async function OverviewPage() {
  const features = await fetchGeoBoundaries();

  return (
    <AppShell>
      <OverviewSection initialFeatures={features} />
    </AppShell>
  );
}
