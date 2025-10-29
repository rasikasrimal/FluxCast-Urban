import AppShell from '@/components/layout/AppShell';
import ScenarioPanel from '@/features/scenarios/ScenarioPanel';
import { getDemand } from '@/lib/ember';
import { resampleDemandToHourly } from '@/lib/demand';

export default async function ScenariosPage() {
  const demand = await getDemand();
  const baseline = resampleDemandToHourly(demand.thin ?? [], 168, demand.range);

  return (
    <AppShell>
      <ScenarioPanel baseline={baseline} />
    </AppShell>
  );
}
