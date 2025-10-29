# Onboarding & Setup Guide

Prerequisites
- Node.js 20.9+ and pnpm 9.x
- Git, a modern browser, and optionally R for the analytics service

Install dependencies
- From the repo root: `pnpm install`

Configure environment
- Copy `apps/web/.env.example` to `apps/web/.env.local` and edit values.
- If you have the analytics backend running, set `ANALYTICS_API_URL` to its base URL.

Run the web app
- Dev: `pnpm --filter @fluxcast/web dev` (http://localhost:3000)
- Build: `pnpm --filter @fluxcast/web build`
- Start: `pnpm --filter @fluxcast/web start`

Optional: run the ETL worker stub
- `pnpm --filter @fluxcast/etl-worker dev`

Notes
- If a previous dev server is running, remove the lock at `apps/web/.next/dev/lock` after stopping the process.
- Tailwind v3 is pinned; do not mix Tailwind 4 alpha in this workspace.

