# Implementation Details

Code structure
- Monorepo with pnpm workspaces.
- `apps/web` â€” Next.js 16 app (App Router).
- `apps/etl-worker` â€” Node worker scaffold (BullMQ planned).
- `packages/ui` â€” Shared UI primitives (e.g., Button).
- `packages/tsconfig` â€” Central TS configs.
- `packages/config` â€” Shared lint/tailwind config.

Key modules
- `apps/web/stores/district-data.tsx` â€” Fetches `/api/districts`, assigns synthetic `energy_twh` values, and exposes them via React context.
- `apps/web/components/charts/LoadHeatmap.tsx` â€” SVG choropleth built with D3.
- `apps/web/features/overview/OverviewSection.tsx` â€” Overview KPI cards plus the choropleth.
- `apps/web/features/districts/DistrictsExplorer.tsx` â€” Combined map and ranking table for drilldowns.
- `apps/web/features/scenarios/ScenarioPanel.tsx` â€” Scenario simulator applying growth multipliers to cached features.
- `apps/web/features/models/CapacityTable.tsx` â€” Distribution analytics and top-district summaries.

Important logic
- Deterministic hashing (`seededRandom`) ensures synthetic `energy_twh` values remain stable between renders.
- Context-driven data sharing avoids duplicate fetches across pages.
- D3 projections (`geoMercator`) resize automatically to the SVG viewport for responsive layouts.

Configuration & env
- `apps/web/.env.local` â€” local environment; see `.env.example` (no secrets required for GeoBoundaries).
- `NEXT_PUBLIC_API_BASE_URL` â€” optional client base for API (often `/api`).

Dependencies
- Next 16 / React 19.2 / Tailwind 3.x / TypeScript 5.6 / ESLint 9 / Vitest 2 / D3 7.



Recent UI changes (maps, tables, theming)
- Dark-surface tokens: Introduced CSS variables and utility helpers in `apps/web/styles/globals.css` (`fc-surface`, `fc-border`, `fc-divider`, `fc-text-*`). All panels and tables use these instead of hardcoded Tailwind greys.
- Typography and accents: Grey body copy converted to pure white; green KPI accents replaced with energy blue `#38BDF8`. Font stack now prioritizes Apple Helvetica (`'Helvetica Neue', Helvetica, Inter, system-ui, -apple-system, ...`).
- Tables rework: Districts/Scenarios/Models tables share the same dark styling and dividers, with scroll wrappers removed where requested and column sorting added:
  - `/districts`: sortable by District/ISO/Energy/Share (defaults Energy desc).
  - `/scenarios`: sortable by District/Baseline/Scenario/Δ/%, defaults Baseline desc.
- Leaderboard logic: Top 5 districts bar widths are max-relative (top bar 100%); percentage labels still show share of total.

Map (Mapbox GL) integration
- Ocean/background: Programmatic restyle to match app background via `applyOceanColor` (background, water, waterways) and `applyAtmospherics` (fog/light flattened).
- Container polish: Rounded map container with overflow clipping; global CSS removes any canvas/map outline or box-shadow.
- Controls: Added an icon-only Lock/Unlock toggle (pan/zoom off by default) and a Reset View button that flies back to Sri Lanka at the default zoom.
- Theme safety: On style changes (e.g., when switching light/dark basemaps) the water + atmospherics reapply after the style load event.

Components and paths touched
- Map: `apps/web/components/maps/DistrictMap.tsx` (ocean/atmospherics, lock/unlock, reset, overlay restyle).
- Overview: `apps/web/features/overview/OverviewSection.tsx` (flat summary cards; map aspect box; container cleanup).
- Tables: `apps/web/features/districts/DistrictsExplorer.tsx`, `apps/web/features/scenarios/ScenarioPanel.tsx`, `apps/web/features/models/CapacityTable.tsx` (dark styling + sorting + white text).
- Styling tokens: `apps/web/styles/globals.css` (CSS variables/utilities and Mapbox outline overrides).
