# Runbook (Operations)

## Common procedures
- Restart web app: stop the process manager (or Ctrl+C locally), then `pnpm --filter @fluxcast/web start`.
- Clear stale dev lock: remove `apps/web/.next/dev/lock` after ensuring no `next dev` is running.
- Verify dataset route: `GET /api/districts` should return the GeoBoundaries FeatureCollection with a 200 response.

## Troubleshooting
- Port in use: dev server may shift to 3001 automatically; free port 3000 or update config.
- Tailwind/PostCSS error: ensure Tailwind 3.x is installed (workspace override is set).
- Empty dashboards: confirm `/api/districts` responds and that the static GeoJSON exists at `public/data/lka_districts.geojson`.

## Logs
- Next.js logs to stdout/stderr; capture via your process manager.
- Add structured logging to `/api/districts` if you need deeper auditing (e.g., request latency, cache hits).

## Backups & recovery
- The app itself is stateless. Ensure the GeoJSON file is included in backups or image artefacts alongside the app binaries.

## Dataset updates
- To refresh boundaries, replace `apps/web/public/data/lka_districts.geojson` with the new release and redeploy.
- Keep the attribution “GeoBoundaries Sri Lanka Districts (CC BY 4.0)” visible in every deployment.
