import AppShell from '@/components/layout/AppShell';
import ScenarioPanel from '@/features/scenarios/ScenarioPanel';
import { fetchForecast } from '@/lib/forecast';

export default async function ScenariosPage() {
  const baseline = await fetchForecast(12, 72);

  return (
    <AppShell>
      <ScenarioPanel forecast={baseline} />
    </AppShell>
  );
}
