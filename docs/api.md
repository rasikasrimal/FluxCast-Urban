# API Design & Contracts

Overview
- The web app exposes Next.js API routes that proxy to the external R Plumber analytics service when `ANALYTICS_API_URL` is set. If unset, local stubs return realistic development data so the UI remains functional.

Authentication
- None in the stub. If the upstream requires auth, add headers in the route handlers and provide secrets via environment variables.

Environment variables
- `ANALYTICS_API_URL` — Base URL of the R analytics service (e.g., `http://localhost:8000`).
- `NEXT_PUBLIC_API_BASE_URL` — Optional, for client‑side fetches; server components default to relative routes.

Endpoints (web app)

1) GET `/api/forecast?district_id=<id>&horizon=<hours>`
- Description: Returns an hourly forecast with uncertainty intervals.
- Query params:
  - `district_id` string|number (required)
  - `horizon` number in [1..168] (default 24)
- Response:
```
{
  "district_id": "metro-core",
  "issued_at": "2025-10-29T12:00:00Z",
  "horizon": 24,
  "points": [
    { "t": "2025-10-29T12:00:00Z", "mean": 1832, "lo80": 1760, "hi80": 1900, "lo95": 1705, "hi95": 1960 }
  ],
  "model_version": "stub_v0.1.0"
}
```

2) POST `/api/scenario`
- Description: Submit a scenario for simulation by the analytics backend.
- Body: JSON, free‑form; forwarded as‑is upstream.
- Response (stub):
```
{ "scenario_id": "stub-abc123", "received": { ... }, "status": "queued", "eta_seconds": 5 }
```

3) GET `/api/models/registry`
- Description: List model versions/metrics.
- Response (stub):
```
{ "models": [ { "name": "brms_ar", "version": "0.6.2", "metric": { "mape": 6.7, "rmse": 48.2 } } ],
  "updated_at": "2025-10-29T12:00:00Z" }
```

4) GET `/api/health`
- Description: Health check for the web API surface.
- Response: `{ "status": "ok", "source": "FluxCast Urban stub" }`

Upstream (R Plumber) expectations
- Mirror the above endpoints and shapes where possible.
- Add authentication and rate‑limit strategy as needed; the web app routes can forward headers and implement backoff.
