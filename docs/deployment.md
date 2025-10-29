# Deployment Guide

Environments
- Staging/Local: Node 20.9+, single VM/container
- Production: Node 20.9+, process manager (PM2/systemd) or platform (Vercel/Render/Fly)

Prerequisites
- Set environment variables in `apps/web/.env` or platform secrets:
  - `ANALYTICS_API_URL` — upstream R Plumber base URL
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
- GET `/api/health` returns `{ status: 'ok' }`
- GET `/api/forecast?district_id=metro-core&horizon=1` returns a JSON payload

