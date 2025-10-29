# FluxCast Urban Web

FluxCast Urban is a Next.js 16 dashboard that surfaces energy demand intelligence for city operators. The dashboard now sources its geography from the GeoBoundaries Sri Lanka ADM2 dataset and generates synthetic energy demand estimates for visualisation across the overview, district explorer, scenario simulator, and distribution analysis pages.

## Getting started

```bash
cd apps/web
pnpm install
pnpm dev
```

The development server boots at http://localhost:3000. District geometry and synthetic demand are fetched from `/api/districts`, which reads the cached GeoJSON in `public/data`.

### Data source

The `/api/districts` route serves `public/data/lka_districts.geojson` directly. The client fetches this resource on initial page load, assigns deterministic synthetic energy values to each district, and stores them in context for reuse across charts, tables, and simulations. No external API keys are required.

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
