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
