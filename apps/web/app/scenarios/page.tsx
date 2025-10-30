import { AppShell } from '@/components/layout/AppShell';
import ScenarioPanel from '@/features/scenarios/ScenarioPanel';
import { DistrictDataProvider } from '@/stores/district-data';

export default function ScenariosPage() {
  return (
    <AppShell>
      <DistrictDataProvider>
        <ScenarioPanel />
      </DistrictDataProvider>
    </AppShell>
  );
}
