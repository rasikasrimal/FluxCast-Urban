# FluxCast Urban Web

FluxCast Urban is a Next.js 16 dashboard that surfaces energy demand intelligence for city operators. The Ember Energy API provides monthly demand, generation, capacity, and carbon intensity data that the app reshapes into live KPIs, a resampled forecast band chart, a district heatmap, scenario controls, and capacity trend tables.

## Getting started

```bash
cd apps/web
pnpm install
pnpm dev
```

The development server boots at http://localhost:3000. Stubbed data is served automatically when Ember credentials are not configured.

### Environment variables

Copy `.env.example` to `.env.local` and populate values as required:

- `EMBER_BASE` — Ember API base URL (defaults to `https://api.ember-energy.org/v1`).
- `EMBER_API_KEY` — Ember API key (required for live data).
- `NEXT_PUBLIC_API_BASE_URL` — explicit API base for client-side fetches (defaults to same-origin).
- `NEXT_PUBLIC_MAPBOX_TOKEN` — Mapbox access token for the district heatmap.
- `NEXT_PUBLIC_WS_URL` — WebSocket endpoint for realtime nowcast ticks.

### Ember API quickstart

```bash
cp apps/web/.env.example apps/web/.env.local
echo "EMBER_API_KEY=your_key" >> apps/web/.env.local
```

Validate the proxy by calling the local route handler (the server appends the key for you):

```bash
curl "http://localhost:3000/api/ember/demand?entity_code=LKA&start_date=2020-01"
```

Responses include both the raw Ember payload and a thin series tailored for dashboard visualisations.

> Data Source: Ember (CC BY 4.0)

### Testing

```bash
pnpm test
```

### Production build

```bash
pnpm build
pnpm start
```

The dashboard honours WCAG AA focus states, uses Tailwind for layout, and avoids box shadows in favour of borders and rings.
