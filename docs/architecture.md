# System Architecture / Design

High‑level architecture

  Browser
    │
    ▼
  Next.js 16 App (apps/web)
    ├─ App Router (Server Components)
    ├─ API Routes: /api/ember/demand, /api/ember/generation, /api/ember/capacity, /api/ember/ci, /api/ember/options/*
    └─ Proxy (proxy.ts) for future rewrites/redirects
    │
    ▼
  Ember Energy API (external service)
    ├─ /electricity-demand/monthly
    ├─ /electricity-generation/monthly
    ├─ /installed-capacity/monthly
    └─ /carbon-intensity/monthly
    
  ETL Worker (apps/etl-worker)
    └─ BullMQ (planned) for ingestion/retraining jobs

Data flow (demand)
1) Overview server component requests the monthly demand payload.
2) Web server calls internal `/api/ember/demand`, which appends the Ember API key and retries transient failures.
3) The proxy returns both the raw Ember JSON and a thin `{ date, demand_twh }` series (plus min/max bounds when available).
4) The client resamples the monthly values to an hourly curve for the forecast bands and KPI metrics.

Technology stack
- Framework: Next.js 16 (Node 20.9+), React 19.2, Turbopack, React Compiler.
- Styling: Tailwind CSS 3.x.
- State: Zustand 5 (lightweight, used sparingly).
- Language/tooling: TypeScript 5.6, pnpm 9, ESLint 9, Vitest 2.
- Worker: Node + BullMQ (stubbed in this repo).
- Maps/Charts: Mapbox GL and Plotly/D3 (placeholders present).

Key modules
- apps/web/app/api/ember/* — Ember dataset proxies with shared retry/timeout logic.
- apps/web/lib/ember.ts — SSR/client-safe helpers that call the internal routes and dedupe/sort data.
- apps/web/lib/demand.ts — Resamples monthly demand into an hourly shape for charts and scenarios.
- apps/web/components/cards/EnergyDemandCards.tsx — Overview KPI cards.
- apps/etl-worker — ETL/retraining job scaffolding.

Database design
- None in this repository. Upstream analytics and storage are external (R service, model registry). If persistence is added later, document schema and ERDs here.

API design
- See docs/api.md for endpoints, parameters, and response shapes.

Non‑goals
- No in‑repo R runtime or database; those are deployed separately and referenced via environment variables.
