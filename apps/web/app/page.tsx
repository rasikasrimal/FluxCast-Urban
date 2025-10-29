import { Suspense } from 'react';
import EnergyDemandCards from '@/components/cards/EnergyDemandCards';

export default function OverviewPage() {
  return (
    <main className="p-6">
      <h1 className="text-3xl font-semibold">FluxCast Urban Overview</h1>
      <Suspense
        fallback={
          <section className="mt-6">
            <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-lg border border-slate-200 bg-slate-100" />
              ))}
            </div>
          </section>
        }
      >
        <EnergyDemandCards />
      </Suspense>
    </main>
  );
}
