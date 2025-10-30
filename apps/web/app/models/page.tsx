import { AppShell } from '@/components/layout/AppShell';
import CapacityTable from '@/features/models/CapacityTable';
import { DistrictDataProvider } from '@/stores/district-data';

export default function ModelsPage() {
  return (
    <AppShell>
      <DistrictDataProvider>
        <CapacityTable />
      </DistrictDataProvider>
    </AppShell>
  );
}
