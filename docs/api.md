# API Design & Contracts

The FluxCast Urban web application now consumes a single static dataset sourced from the [GeoBoundaries Sri Lanka ADM2 release](https://github.com/wmgeolab/geoBoundaries). The GeoJSON file ships with the repository under `apps/web/public/data/lka_districts.geojson`. A lightweight Next.js route exposes the data to the client while keeping the fetch logic consistent across pages.

## Environment variables

No API keys are required for the GeoBoundaries dataset. Client fetches hit the same-origin route handler and reuse the cached JSON. The legacy Ember-specific variables (`EMBER_BASE`, `EMBER_API_KEY`) are no longer needed.

## Route handlers

### GET `/api/districts`
- Description: Serves the cached Sri Lanka ADM2 GeoJSON from `public/data/lka_districts.geojson`.
- Response: Standard GeoJSON FeatureCollection. Each feature includes `shapeName`, `shapeISO`, and other GeoBoundaries metadata. The client augments each feature with a deterministic `energy_twh` value.
- Caching: The file contents are cached in-memory after the first read to avoid repeated disk I/O.
- Error handling: Returns `{ error: 'Unable to load district data' }` with status 500 when the GeoJSON cannot be read.

## Client expectations

- Fetch `/api/districts` once on initial load and store the response in React context (`DistrictDataProvider`).
- Derive any synthetic metrics (totals, averages, scenario deltas) on the client using the cached features.
- Keep the attribution “GeoBoundaries Sri Lanka Districts (CC BY 4.0)” visible across the UI.

These contracts provide a stable interface for React components and tests while avoiding external network dependencies.
