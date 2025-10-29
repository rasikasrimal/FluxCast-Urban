# Implementation Details

Code structure
- Monorepo with pnpm workspaces.
- `apps/web` — Next.js 16 app (App Router).
- `apps/etl-worker` — Node worker scaffold (BullMQ planned).
- `packages/ui` — Shared UI primitives (e.g., Button).
- `packages/tsconfig` — Central TS configs.
- `packages/config` — Shared lint/tailwind config.

Key modules
- `apps/web/components/cards/EnergyDemandCards.tsx` — KPI cards.
- `apps/web/lib/demand.ts` — Resamples Ember monthly demand to hourly for charts.
- `apps/web/lib/ember.ts` — Client helper for Ember-backed routes.
- `apps/web/app/api/ember/*` — Route handlers for demand, generation, capacity, carbon intensity, and options.

Important logic
- KPI derivation computes monthly demand variance, YoY fuel growth counts, and latest data currency from Ember payloads.
- Demand resampler shapes monthly data into a smooth hourly curve for the forecast bands and scenario simulator.

Configuration & env
- `apps/web/.env.local` — local environment; see `.env.example`.
- `EMBER_API_KEY` — Ember API key (server-only).
- `EMBER_BASE` — optional Ember base URL override.
- `NEXT_PUBLIC_API_BASE_URL` — optional client base for API (often `/api`).
- `NEXT_PUBLIC_MAPBOX_TOKEN` — maps.

Dependencies
- Next 16 / React 19.2 / Tailwind 3.x / Zustand 5 / TypeScript 5.6 / ESLint 9 / Vitest 2.

