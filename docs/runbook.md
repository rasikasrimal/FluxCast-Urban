# Runbook (Operations)

## Common procedures
- Restart web app: stop the process manager (or Ctrl+C locally), then `pnpm --filter @fluxcast/web start`.
- Clear stale dev lock: remove `apps/web/.next/dev/lock` after ensuring no `next dev` is running.
- Verify Ember proxy: `GET /api/ember/demand` should return `{ raw, thin }` with a 200 response.

## Troubleshooting
- Port in use: dev server may shift to 3001 automatically; free port 3000 or update config.
- Tailwind/PostCSS error: ensure Tailwind 3.x is installed (workspace override is set).
- Empty dashboards: confirm `EMBER_API_KEY` is populated and valid. The proxy will return `{ error: 'Invalid Ember API key' }` on 403 responses.

## Logs
- Next.js logs to stdout/stderr; capture via your process manager.
- Add structured logging to the Ember route handlers if you need deeper auditing (e.g., upstream latency or rate-limit events).

## Backups & recovery
- The app itself is stateless; backups apply to your Ember account configuration and any downstream analytics stores.

## Rate limits & key rotation
- **Ember Energy**: no hard rate limit is published, but throttle client-side polling and rely on the built-in 600s cache. The proxy retries after 300 ms, 700 ms, and 1500 ms on 429/5xx responses. Rotate `EMBER_API_KEY` via your secrets manager, then redeploy the web app to pick up the new key.
- **Mapbox**: only used for visualisation; rotate `NEXT_PUBLIC_MAPBOX_TOKEN` when expiring.
- **WebSocket feeds**: optional; `NEXT_PUBLIC_WS_URL` can be updated without redeploying the server components.

Keep the attribution “Data Source: Ember (CC BY 4.0)” visible in every deployment.
