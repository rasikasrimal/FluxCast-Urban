# FluxCast Urban Web

FluxCast Urban is a Next.js 16 dashboard that surfaces energy demand intelligence for city operators. The app renders live KPIs, a 72 hour forecast band chart, district heatmap, scenario controls, and a model registry table.

## Getting started

```bash
cd apps/web
pnpm install
pnpm dev
```

The development server boots at http://localhost:3000. Stubbed data is served automatically when `ANALYTICS_API_URL` is not configured.

### Environment variables

Copy `.env.example` to `.env.local` and populate values as required:

- `ANALYTICS_API_URL` — upstream analytics base URL (optional, enables live data).
- `NEXT_PUBLIC_API_BASE_URL` — explicit API base for client-side fetches (defaults to same-origin).
- `NEXT_PUBLIC_MAPBOX_TOKEN` — Mapbox access token for the district heatmap.
- `NEXT_PUBLIC_WS_URL` — WebSocket endpoint for realtime nowcast ticks.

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
