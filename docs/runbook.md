# Runbook (Operations)

Common procedures
- Restart web app: stop the process manager (or Ctrl+C locally), then `pnpm --filter @fluxcast/web start`.
- Clear stale dev lock: remove `apps/web/.next/dev/lock` after ensuring no `next dev` is running.
- Verify health: `GET /api/health` should return `{ status: 'ok' }`.

Troubleshooting
- Port in use: dev server may shift to 3001 automatically; free port 3000 or update config.
- Tailwind/PostCSS error: ensure Tailwind 3.x is installed (workspace override is set).
- Build fails fetching forecast during SSR: ensure `ANALYTICS_API_URL` is reachable or rely on the stubbed `/api/forecast` by not forcing absolute client base for server calls.

Logs
- Next.js logs to stdout/stderr; capture via your process manager.
- Add structured logging to API routes if needed.

Backups & recovery
- No persistence in this repo; backups apply to the external analytics service and any model registry you operate.

ETL jobs
- Worker is stubbed; once queues are wired, expose health endpoints and retry/backoff settings here.

Versioning
- Use SemVer for the web app. Record notable changes in CHANGELOG once established.

## Rate limits & key rotation
- **Electricity Maps**: hard limit enforced via `auth-token`. Retries back off at 200ms, 400ms, and 800ms before surfacing errors. Rotate tokens quarterly or when alerts note increased 429 responses. Store the token in the secrets manager and redeploy the web app after updating `ELECTRICITYMAPS_TOKEN`.
- **OpenWeatherMap**: the One Call tier allows 1,000 requests/day by default. The worker snapshots run hourly for four districts, well under quota. Rotate `OWM_API_KEY` via the secrets manager and ensure both the web app and ETL worker receive the update.
- **CKAN portal**: anonymous access with bursty response times. The ETL backfill job already retries three times per request—monitor logs for repeated failures and pause jobs if the portal announces maintenance.
- **R Plumber service**: configure per-environment rate limits upstream. The web API forwards errors transparently; use `/api/health` to confirm availability before large batch jobs.
