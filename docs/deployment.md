# Deployment Guide

Environments
- Staging/Local: Node 20.9+, single VM/container
- Production: Node 20.9+, process manager (PM2/systemd) or platform (Vercel/Render/Fly)

Prerequisites
- No external API keys are required. Ensure the static dataset `apps/web/public/data/lka_districts.geojson` is deployed alongside the app.
- Optionally set `NEXT_PUBLIC_API_BASE_URL` when the app is behind a reverse proxy.

Build and start (VM)
- From repo root:
  - `pnpm install`
  - `pnpm --filter @fluxcast/web build`
  - `pnpm --filter @fluxcast/web start`

Vercel
- Import `apps/web` as the project (monorepo) and deploy. Node 20+ runtime is required. No secrets are necessary.

CI/CD (suggested)
- Lint → Build → Type check → (optional) Vitest → Deploy
- Cache pnpm store across jobs for faster builds.

Rollback
- Re‑deploy the previous successful build or pin the previous image.

Operational checks
- GET `/api/districts` returns the GeoJSON FeatureCollection with HTTP 200
- Overview, Districts, and Scenarios pages render the choropleth map and tables with synthetic energy values
