# System Architecture / Design

High‑level architecture

  Browser
    │
    ▼
  Next.js 16 App (apps/web)
    ├─ App Router (Server Components)
    ├─ API Route: /api/districts (serves cached GeoJSON)
    └─ Proxy (proxy.ts) for future rewrites/redirects
    │
    ▼
  Static dataset (GeoBoundaries Sri Lanka ADM2 GeoJSON)

  ETL Worker (apps/etl-worker)
    └─ BullMQ (planned) for ingestion/retraining jobs

Data flow (district energy)
1) Overview/Districts/Scenarios pages render within a `DistrictDataProvider`.
2) The provider fetches `/api/districts` once, which returns the static GeoJSON.
3) The client assigns deterministic synthetic `energy_twh` values to each feature and stores the enriched collection in context.
4) Downstream components (choropleth map, ranking table, scenario simulator, distribution analysis) derive their metrics from the cached features.

Technology stack
- Framework: Next.js 16 (Node 20.9+), React 19.2, Turbopack, React Compiler.
- Styling: Tailwind CSS 3.x.
- State: React context via `DistrictDataProvider` (Zustand remains available but unused).
- Language/tooling: TypeScript 5.6, pnpm 9, ESLint 9, Vitest 2.
- Worker: Node + BullMQ (stubbed in this repo).
- Maps/Charts: D3 (for the SVG choropleth) and Plotly (existing dependencies).

Key modules
- `apps/web/app/api/districts/route.ts` — Serves the cached GeoBoundaries GeoJSON.
- `apps/web/stores/district-data.tsx` — React context fetching and caching district features with synthetic energy values.
- `apps/web/components/charts/LoadHeatmap.tsx` — D3-powered choropleth map with hover tooltips.
- `apps/web/features/districts/DistrictsExplorer.tsx` — Combined map and ranking table.
- `apps/web/features/scenarios/ScenarioPanel.tsx` — Scenario simulator using synthetic demand multipliers.
- `apps/web/features/models/CapacityTable.tsx` — Distribution analytics for district demand.

Database design
- None in this repository. Upstream analytics and storage are external (R service, model registry). If persistence is added later, document schema and ERDs here.

API design
- See `docs/api.md` for the `/api/districts` contract.

Non‑goals
- No external API dependencies beyond the static GeoJSON checked into the repo.
