# System Architecture / Design

High‑level architecture

  Browser
    │
    ▼
  Next.js 16 App (apps/web)
    ├─ App Router (Server Components)
    ├─ API Routes: /api/forecast, /api/scenario, /api/models/registry, /api/health
    └─ Proxy (proxy.ts) for future rewrites/redirects
    │
    ▼
  R Analytics (Plumber, external service)
    ├─ /forecast (GET)
    ├─ /scenario (POST)
    └─ /models/registry (GET)
    
  ETL Worker (apps/etl-worker)
    └─ BullMQ (planned) for ingestion/retraining jobs

Data flow (forecast)
1) UI server component requests energy snapshot.
2) Web server calls internal /api/forecast.
3) If ANALYTICS_API_URL is configured, proxy to the R service; otherwise return a stub.
4) UI computes KPIs (current MW, deltas, peaks) and renders cards.

Technology stack
- Framework: Next.js 16 (Node 20.9+), React 19.2, Turbopack, React Compiler.
- Styling: Tailwind CSS 3.x.
- State: Zustand 5 (lightweight, used sparingly).
- Language/tooling: TypeScript 5.6, pnpm 9, ESLint 9, Vitest 2.
- Worker: Node + BullMQ (stubbed in this repo).
- Maps/Charts: Mapbox GL and Plotly/D3 (placeholders present).

Key modules
- apps/web/app/api/forecast/route.ts — Forecast proxy/stub.
- apps/web/lib/forecast.ts — Shared forecast client (SSR‑safe).
- apps/web/lib/energy.ts — Derives KPI snapshot from forecast payloads.
- apps/web/components/cards/EnergyDemandCards.tsx — Overview KPI cards.
- apps/etl-worker — ETL/retraining job scaffolding.

Database design
- None in this repository. Upstream analytics and storage are external (R service, model registry). If persistence is added later, document schema and ERDs here.

API design
- See docs/api.md for endpoints, parameters, and response shapes.

Non‑goals
- No in‑repo R runtime or database; those are deployed separately and referenced via environment variables.
