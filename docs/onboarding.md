# Onboarding & Setup Guide

Prerequisites
- Node.js 20.9+ and pnpm 9.x
- Git and a modern browser

Install dependencies
- From the repo root: `pnpm install`

Configure environment
- Copy `apps/web/.env.example` to `apps/web/.env.local` if you need to override defaults (no API keys required).
- Optionally set `NEXT_PUBLIC_API_BASE_URL` when deploying behind a reverse proxy.

Run the web app
- Dev: `pnpm --filter @fluxcast/web dev` (http://localhost:3000)
- Build: `pnpm --filter @fluxcast/web build`
- Start: `pnpm --filter @fluxcast/web start`

Optional: run the ETL worker stub
- `pnpm --filter @fluxcast/etl-worker dev`

Notes
- If a previous dev server is running, remove the lock at `apps/web/.next/dev/lock` after stopping the process.
- Tailwind v3 is pinned; do not mix Tailwind 4 alpha in this workspace.
