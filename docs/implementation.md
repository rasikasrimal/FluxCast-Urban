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
- `apps/web/lib/energy.ts` — Derives KPIs from forecast response.
- `apps/web/lib/forecast.ts` — Upstream/stub forecast client.
- `apps/web/app/api/*` — Route handlers for forecast, scenario, models, health.

Important logic
- KPI derivation computes current MW, delta% vs previous hour, 24h peak/min, and +1h/+3h/+24h forecasts from hourly points.
- Forecast client returns upstream data when `ANALYTICS_API_URL` is set; otherwise generates a realistic sinusoid with noise.

Configuration & env
- `apps/web/.env.local` — local environment; see `.env.example`.
- `ANALYTICS_API_URL` — upstream R API base.
- `NEXT_PUBLIC_API_BASE_URL` — optional client base for API (often `/api`).
- `NEXT_PUBLIC_MAPBOX_TOKEN` — maps.

Dependencies
- Next 16 / React 19.2 / Tailwind 3.x / Zustand 5 / TypeScript 5.6 / ESLint 9 / Vitest 2.

