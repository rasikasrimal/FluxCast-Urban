# Deployment Guide

Environments
- Staging/Local: Node 20.9+, single VM/container
- Production: Node 20.9+, process manager (PM2/systemd) or platform (Vercel/Render/Fly)

Prerequisites
- Set environment variables in `apps/web/.env` or platform secrets:
  - `EMBER_API_KEY` — required for live Ember queries (keep server-side)
  - `EMBER_BASE` — optional override for the Ember API base URL
  - `NEXT_PUBLIC_API_BASE_URL` — optional, client base for API (often `/api`)
  - `NEXT_PUBLIC_MAPBOX_TOKEN` — if maps are enabled

Build and start (VM)
- From repo root:
  - `pnpm install`
  - `pnpm --filter @fluxcast/web build`
  - `pnpm --filter @fluxcast/web start`

Vercel
- Import `apps/web` as the project (monorepo), set env vars in Vercel dashboard, and deploy. Node 20+ runtime is required.

CI/CD (suggested)
- Lint → Build → Type check → (optional) Vitest → Deploy
- Cache pnpm store across jobs for faster builds.

Rollback
- Re‑deploy the previous successful build or pin the previous image. Keep env vars unchanged unless rolling back a config change.

Operational checks
- GET `/api/ember/demand` returns a `{ raw, thin }` payload with HTTP 200
- GET `/api/ember/generation?series=Solar` returns series data for configured entities

