# Implementation Details

Code structure
- Monorepo with pnpm workspaces.
- `apps/web` — Next.js 16 app (App Router).
- `apps/etl-worker` — Node worker scaffold (BullMQ planned).
- `packages/ui` — Shared UI primitives (e.g., Button).
- `packages/tsconfig` — Central TS configs.
- `packages/config` — Shared lint/tailwind config.

Key modules
- `apps/web/stores/district-data.tsx` — Fetches `/api/districts`, assigns synthetic `energy_twh` values, and exposes them via React context.
- `apps/web/components/charts/LoadHeatmap.tsx` — SVG choropleth built with D3.
- `apps/web/features/overview/OverviewSection.tsx` — Overview KPI cards plus the choropleth.
- `apps/web/features/districts/DistrictsExplorer.tsx` — Combined map and ranking table for drilldowns.
- `apps/web/features/scenarios/ScenarioPanel.tsx` — Scenario simulator applying growth multipliers to cached features.
- `apps/web/features/models/CapacityTable.tsx` — Distribution analytics and top-district summaries.

Important logic
- Deterministic hashing (`seededRandom`) ensures synthetic `energy_twh` values remain stable between renders.
- Context-driven data sharing avoids duplicate fetches across pages.
- D3 projections (`geoMercator`) resize automatically to the SVG viewport for responsive layouts.

Configuration & env
- `apps/web/.env.local` — local environment; see `.env.example` (no secrets required for GeoBoundaries).
- `NEXT_PUBLIC_API_BASE_URL` — optional client base for API (often `/api`).

Dependencies
- Next 16 / React 19.2 / Tailwind 3.x / TypeScript 5.6 / ESLint 9 / Vitest 2 / D3 7.
