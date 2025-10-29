# FluxCast Urban — Frontend Standards

Guidelines for building and maintaining the **Next.js + TypeScript** frontend powering the **FluxCast Urban** dashboard — a real-time platform for visualizing city-wide energy demand, climate correlations, and forecasting insights from the R analytics backend.

---

## 🎯 Goal & Scope

The **FluxCast Urban Frontend** is designed to provide:
- Real-time and forecasted **energy demand visualizations** per city district.  
- **Uncertainty-aware predictions** (80% & 95% intervals) from R Bayesian models.  
- **Scenario simulation dashboards** for policy or behavioral interventions.  
- Spatial **heatmaps and trend visualizations** linked with climate and mobility data.  
- A seamless user interface for **analysts, city planners, and sustainability teams**.

This app communicates with the **R Plumber analytics API** for model scoring, causal inference, and time-series forecasting.

---

## ⚙️ Tech Stack Snapshot

| Layer | Technology | Notes |
|-------|-------------|-------|
| Framework | **Next.js 16 (TypeScript)** | App Router + Server Actions |
| UI Framework | **Tailwind CSS 3** + **shadcn/ui** + **Radix Primitives** | Modern, accessible UI |
| Charts | **Plotly.js** / **D3.js** | Forecast bands, uncertainty plots |
| Maps | **Mapbox GL JS** | District-level spatial overlays |
| State | **Zustand 5** | Lightweight reactive stores |
| Animation | **Framer Motion** | Subtle motion feedback |
| Icons | **Lucide** | Unified iconography |
| Data Transport | Fetch / WebSocket | Real-time data updates |

> **Runtime requirements**: Node.js **20.9+** and pnpm **9.x**. The workspace leans on the Next.js 16 defaults (Turbopack, Cache Components, React Compiler) so older Node versions will not boot the dev server.

### Next.js 16 highlights we rely on

- **Cache Components** are enabled in `apps/web/next.config.mjs` so routes can opt into Partial Pre-Rendering without forfeiting dynamic data.
- **React Compiler** improves rendering performance for the shared UI primitives—remember to keep components pure for best results.
- **proxy.ts** replaces the legacy middleware entry point; future API rewrites should live there to keep the network boundary explicit.
- **Turbopack filesystem cache** is enabled for faster cold starts on large refactors.

---

## 📂 Directory Layout

```text
apps/web/
  app/
    page.tsx                     # Overview dashboard
    districts/page.tsx           # District-level metrics
    scenarios/page.tsx           # Scenario simulation UI
    models/page.tsx              # Model registry and performance
    api/health/route.ts          # API proxy
  components/
    charts/ForecastBands.tsx
    charts/LoadHeatmap.tsx
    maps/DistrictMap.tsx
    ui/...
  features/
    overview/
    districts/
    scenarios/
    models/
  lib/
    api-client.ts                # Typed fetchers (R API → Next proxy)
    sockets.ts                   # WebSocket client
    mapbox.ts                    # Map configuration
    formats.ts                   # Number, unit, and date utilities
  stores/
    useForecastStore.ts
    useScenarioStore.ts
  styles/
    globals.css
  public/
  next.config.mjs
  tailwind.config.ts
  package.json
```
🎨 Visual & Interaction Rules
Design Principles

Clarity — Make energy and climate signals instantly readable.

Consistency — Unified color palette and typography.

Simplicity — Minimal visual noise; no drop shadows or complex gradients.

Responsiveness — Dashboards must scale to all viewports.

Styling Constraints

No shadows (shadow-none everywhere). Use borders, contrast, or rings for depth.

Focus indicators: use ring-1, ring-2, or focus-visible:ring utilities.

Motion: use scale, opacity, or translation—not shadows—for hover/active feedback.

Spacing: maintain 4px rhythm for margin, padding, and gap utilities.

Typography & Colors

text-3xl: headline KPIs

text-xl: section headers

text-base: body copy

text-xs: captions, timestamps

Palette rules:

One neutral family (zinc/stone).

Two accent hues for energy and climate layers (e.g., green–blue).

All themes via CSS variables (bg-accent, text-primary, etc.).

📊 Visualization Standards

Forecast Bands:

Display mean line + shaded 80/95% intervals.

Tooltip: mean, lo80, hi80, lo95, hi95, model_version.

Spatial Heatmaps:

District polygons colored by current_load or forecast_error.

Tooltip shows load, weather, mobility, and error metrics.

Scenario Comparisons:

Dual charts (baseline vs. scenario).

Delta labels in absolute & percentage terms.

Live Updates:

WebSocket feed for nowcasts.

Skeleton or animate-pulse placeholders while streaming.

🔗 API Contracts

All data is proxied through Ember-backed Next.js route handlers:

Endpoint | Method | Description
---|---|---
`/api/ember/demand` | GET | Monthly demand for configured entities (default `entity_code=LKA`).
`/api/ember/generation` | GET | Monthly generation by series or fuel.
`/api/ember/capacity` | GET | Installed capacity time series by series.
`/api/ember/ci` | GET | Carbon intensity (gCO₂/kWh) for the entity.
`/api/ember/options/{dataset}/{temporal}/{filter}` | GET | Enumerate available filter values for dropdowns.

Response format (example):

```
{
  "raw": { /* Ember JSON */ },
  "thin": [
    { "date": "2024-01", "demand_twh": 1.42 },
    { "date": "2024-02", "demand_twh": 1.38 }
  ],
  "range": { "min": 1.12, "max": 1.71 }
}
```

🧩 Component Defaults
Component	Guideline
Cards, Modals, Tooltips	shadow-none, use border or ring for hierarchy
Buttons	ring-1 focus, translate-y-[1px] active state
Inputs	Clear border + ring-1 focus feedback
Tooltips	Flat color background, no drop shadows
Charts	Rounded edges off; minimal gridlines; clear labels
♿ Accessibility

Use semantic HTML (<main>, <section>, <nav>)

Maintain focus visibility at all times

ARIA live regions for streaming chart updates

Contrast ratio ≥ WCAG 2.1 AA

🧠 State & Performance

Fetch data via Server Components or Server Actions.

Live updates pushed via WebSocket.

Cache recent forecasts with React Query or Zustand.

Debounce re-renders (250ms) for streaming data.

Use react-virtual for large district lists.

🧪 Testing
apps/web/
  __tests__/ember.routes.test.ts
  __tests__/ember.client.test.ts
  __tests__/formats.test.ts
  e2e/ember.smoke.spec.ts


Test coverage:

Unit tests: demand resampling, route error handling

Visual regression: chart rendering (manual for now)

Accessibility: axe checks in CI

💻 Local Development
# install dependencies
pnpm i

# start dev server
pnpm dev  # runs on localhost:3000

# setup environment
cp .env.example .env.local
# edit NEXT_PUBLIC_MAPBOX_TOKEN and NEXT_PUBLIC_WS_URL

Make Targets
web:
	@pnpm --filter @fluxcast/web dev

web-build:
	@pnpm --filter @fluxcast/web build && pnpm --filter @fluxcast/web start

📘 Docs Structure
docs/
  overview.md          # product context, user roles, goals
  architecture.md      # UI data flow, API integration
  api.md               # web-to-R endpoints and payloads
  runbook.md           # deployment and troubleshooting
  onboarding.md        # developer setup and first forecast

🧾 Notes

Always remove inherited shadows with shadow-none.

Promote reusable primitives to packages/ui when shared.

Document new components or patterns in docs/architecture.md.

Keep commits atomic and descriptive; use feature branches.
