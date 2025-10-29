# Onboarding & Setup Guide

Prerequisites
- Node.js 20.9+ and pnpm 9.x
- Git, a modern browser, and Ember API access (obtain an API key from Ember Energy)

Install dependencies
- From the repo root: `pnpm install`

Configure environment
- Copy `apps/web/.env.example` to `apps/web/.env.local` and edit values.
- Set `EMBER_API_KEY` to your Ember credential (server-only) and override `EMBER_BASE` if targeting a non-default region.

Run the web app
- Dev: `pnpm --filter @fluxcast/web dev` (http://localhost:3000)
- Build: `pnpm --filter @fluxcast/web build`
- Start: `pnpm --filter @fluxcast/web start`

Optional: run the ETL worker stub
- `pnpm --filter @fluxcast/etl-worker dev`

Notes
- If a previous dev server is running, remove the lock at `apps/web/.next/dev/lock` after stopping the process.
- Tailwind v3 is pinned; do not mix Tailwind 4 alpha in this workspace.

