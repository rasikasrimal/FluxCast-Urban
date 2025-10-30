# FluxCast Urban - Frontend Standards

Guidelines for building and maintaining the **Next.js + TypeScript** frontend powering the **FluxCast Urban** dashboard, a real-time platform for visualizing city-wide energy demand, climate correlations, and forecasting insights produced by the R analytics services.

---

## Goal and Scope

The **FluxCast Urban Frontend** is designed to provide:

- Real-time and forecasted **energy demand visualizations** per city district
- **Uncertainty-aware predictions** (80% and 95% intervals) from R Bayesian models
- **Scenario simulation dashboards** for policy or behavioral interventions
- Spatial **heatmaps and trend visualizations** linked with climate and mobility data
- A seamless user experience for **analysts, city planners, and sustainability teams**

This application communicates with the **R Plumber analytics API** for model scoring, causal inference, and time-series forecasting.

---

## Tech Stack Snapshot

| Layer        | Technology                                | Notes                                         |
| ------------ | ----------------------------------------- | --------------------------------------------- |
| Framework    | **Next.js 16 (TypeScript)**               | App Router with Server Actions                |
| UI Framework | **Tailwind CSS 3**, **shadcn/ui**, Radix  | Accessible component primitives               |
| Charts       | **Plotly.js**, **D3.js**                  | Forecast bands and uncertainty plots          |
| Maps         | **D3.js**                                 | SVG choropleth overlays                       |
| State        | **Zustand 5**                             | Lightweight reactive stores                   |
| Animation    | **Framer Motion**                         | Subtle motion feedback                        |
| Icons        | **Lucide**                                | Unified iconography                           |
| Transport    | Fetch, WebSocket                          | Real-time data updates                        |

> **Runtime requirements**: Node.js **20.9+** and pnpm **9.x**. The workspace leans on the Next.js 16 defaults (Turbopack, Cache Components, React Compiler) so older Node versions will not boot the development server.

### Next.js 16 Highlights

- **Cache Components** are enabled in `apps/web/next.config.mjs`, allowing Partial Pre-Rendering without forfeiting dynamic data.
- **React Compiler** improves rendering performance for shared UI primitives; keep components pure for best results.
- `proxy.ts` replaces the legacy middleware entry point so future API rewrites can retain an explicit network boundary.
- The **Turbopack filesystem cache** accelerates cold starts on large refactors.

---

## Directory Layout

```text
apps/web/
  app/
    page.tsx                     # Overview dashboard
    districts/page.tsx           # District-level metrics
    scenarios/page.tsx           # Scenario simulation UI
    models/page.tsx              # Model registry and performance
    api/health/route.ts          # API proxy
  components/
    charts/LoadHeatmap.tsx
    ui/...
  features/
    overview/
    districts/
    scenarios/
    models/
    lib/
    formats.ts                   # Number, unit, and date utilities
    types.ts                     # GeoJSON type helpers
  stores/
    district-data.tsx            # GeoJSON fetch + synthetic energy context
  styles/
    globals.css
  public/
  next.config.mjs
  tailwind.config.ts
  package.json
```

---

## Visual and Interaction Rules

### Design Principles

- **Clarity**: Make energy and climate signals instantly readable.
- **Consistency**: Maintain a unified color palette and typography system.
- **Simplicity**: Minimize visual noise, drop shadows, and excessive gradients.
- **Responsiveness**: Dashboards must scale to all viewport sizes.

### Styling Constraints

- Avoid shadows (`shadow-none`). Use borders, contrast, or rings for depth.
- Focus indicators should use `ring-1`, `ring-2`, or `focus-visible:ring` utilities.
- Motion should rely on scale, opacity, or translation rather than shadows.
- Maintain a 4px spacing rhythm for margins, paddings, and gap utilities.

### Typography and Colors

- `text-3xl`: headline KPIs
- `text-xl`: section headers
- `text-base`: body copy
- `text-xs`: captions and timestamps
- Palette: one neutral family (zinc or stone) plus two accent hues (for example, green and blue).
- Themes are configured through CSS variables (`bg-accent`, `text-primary`, and related tokens).

---

## Visualization Standards

### Forecast Bands

- Display mean line plus shaded 80/95 percent intervals.
- Tooltip content: mean, lo80, hi80, lo95, hi95, model_version.

### Spatial Heatmaps

- Color district polygons by `current_load` or `forecast_error`.
- Tooltip content: load, weather, mobility, and error metrics.

### Scenario Comparisons

- Provide dual charts for baseline versus scenario.
- Include delta labels in absolute and percentage terms.

### Live Updates

- Stream nowcasts over WebSocket.
- Show skeleton or `animate-pulse` placeholders while streaming.

---

## Data Contracts

The application consumes a static dataset derived from [GeoBoundaries](https://www.geoboundaries.org/) and exposed via an internal route.

| Endpoint            | Method | Description                                                                                             |
| ------------------- | ------ | ------------------------------------------------------------------------------------------------------- |
| `/api/districts`    | GET    | Serves `public/data/lka_districts.geojson` (Sri Lanka ADM2 polygons). The client synthesizes demand.    |

Response format (example):

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": {
        "shapeName": "Colombo",
        "shapeISO": "LK-11",
        "energy_twh": 4.18
      },
      "geometry": { "type": "MultiPolygon", "coordinates": [] }
    }
  ]
}
```

---

## Component Defaults

| Component               | Guideline                                               |
| ----------------------- | ------------------------------------------------------- |
| Cards, Modals, Tooltips | Use `shadow-none`; rely on border or ring for hierarchy |
| Buttons                 | Apply `ring-1` focus, `translate-y-[1px]` active state  |
| Inputs                  | Provide a clear border plus `ring-1` focus feedback     |
| Tooltips                | Use flat background colors with no drop shadows         |
| Charts                  | Disable rounded edges; keep gridlines minimal           |

---

## Accessibility

- Use semantic HTML (`<main>`, `<section>`, `<nav>`).
- Maintain focus visibility at all times.
- Provide ARIA live regions for streaming chart updates.
- Ensure contrast ratios meet WCAG 2.1 AA.

---

## State and Performance

- Fetch data via Server Components or Server Actions.
- Push live updates with WebSocket.
- Cache recent forecasts with React Query or Zustand.
- Debounce streaming re-renders (250 ms target).
- Use `react-virtual` for large district lists.

---

## Testing

```text
apps/web/
  __tests__/formats.test.ts
```

Test coverage focus:

- Unit: formatting helpers (extend with geo-data utilities as behaviour emerges)
- Visual regression: chart rendering (manual for now)
- Accessibility: axe checks in CI

---

## Local Development

```bash
# install dependencies
pnpm install

# start dev server
pnpm dev  # runs on http://localhost:3000

# setup environment
cp .env.example .env.local
# edit NEXT_PUBLIC_MAPBOX_TOKEN and NEXT_PUBLIC_WS_URL
```

### Make Targets

```make
web:
  pnpm --filter @fluxcast/web dev

web-build:
  pnpm --filter @fluxcast/web build && pnpm --filter @fluxcast/web start
```

---

## Docs Structure

```text
docs/
  overview.md          # product context, user roles, goals
  architecture.md      # UI data flow, API integration
  api.md               # web-to-R endpoints and payloads
  runbook.md           # deployment and troubleshooting
  onboarding.md        # developer setup and first forecast
```

---

## Notes

- Remove inherited shadows with `shadow-none`.
- Promote reusable primitives to `packages/ui` when shared.
- Document new components or patterns in `docs/architecture.md`.
- Keep commits atomic and descriptive by using feature branches.
