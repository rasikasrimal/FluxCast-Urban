# API Design & Contracts

The FluxCast Urban web application proxies the [Ember Energy](https://ember.energy/) datasets through Next.js route handlers. All secrets remain server-side and every handler returns a thin dashboard-friendly representation alongside the original Ember payload.

## Environment variables

- `EMBER_BASE` — Ember API base URL (defaults to `https://api.ember-energy.org/v1`).
- `EMBER_API_KEY` — Ember API key used when proxying upstream requests.
- `NEXT_PUBLIC_API_BASE_URL` — Optional base URL override for client-side fetches (defaults to same-origin).

## Route handlers

The following handlers live under `apps/web/app/api/ember/*`. All responses share the structure `{ raw, thin, ... }` where `raw` is the untouched Ember JSON and `thin` is optimised for UI components. Every handler caches results for 600 seconds and retries transient 429/5xx errors up to three times with exponential backoff.

### 1. GET `/api/ember/demand`
- Description: Fetch monthly electricity demand for Sri Lanka (or another entity).
- Default params: `entity_code=LKA`, `start_date=2015-01`, `is_aggregate_entity=false`, `include_all_dates_value_range=true`.
- Query params: `entity`, `entity_code`, `start_date`, `end_date`, `is_aggregate_entity`, `include_all_dates_value_range`.
- Thin view: `[{ date: string, demand_twh: number }]` plus `range` metadata derived from Ember's `include_all_dates_value_range`.

### 2. GET `/api/ember/generation`
- Description: Fetch monthly electricity generation by series or fuel.
- Default params: `entity_code=LKA`, `start_date=2015-01`, `is_aggregate_entity=false`, `is_aggregate_series=false`.
- Optional params: `series`, `fuel`, `end_date`.
- Thin view: `[{ date, series, generation_twh, share_of_generation_pct? }]`.

### 3. GET `/api/ember/ci`
- Description: Fetch monthly carbon intensity (gCO₂ per kWh).
- Default params: `entity_code=LKA`, `start_date=2015-01`.
- Thin view: `[{ date, emissions_intensity_gco2_per_kwh }]`.

### 4. GET `/api/ember/capacity`
- Description: Fetch monthly installed capacity by technology.
- Default params: `entity_code=LKA`, `start_date=2016-01`, `series=Solar,Wind`, `is_aggregate_series=false`.
- Thin view: `[{ date, series, capacity_gw, capacity_w_per_capita? }]`.

### 5. GET `/api/ember/options/[dataset]/[temporal]/[filter]`
- Description: Proxy Ember's options helper for populating dropdowns (e.g., available entity codes or series).
- Example: `/api/ember/options/electricity-generation/monthly/series`.
- Thin view: `{ options: string[] }` sorted alphabetically.

### Error handling

- Missing `EMBER_API_KEY` → `{ error: 'Missing EMBER_API_KEY', status: 500 }`.
- Upstream `403` → `{ error: 'Invalid Ember API key', status: 403 }`.
- Upstream `404` → `{ error: 'Endpoint not found', status: 404 }`.
- Other non-2xx responses surface as `{ error: 'Upstream <status>', status: <status> }` with HTTP 502.

## Ember integration notes

- Base URL: `${EMBER_BASE}` (default `https://api.ember-energy.org/v1`).
- Auth: `api_key` query parameter appended automatically by the proxy. Keep the key server-side.
- Timeout: Each upstream fetch aborts after 5 seconds.
- Retries: 300 ms, 700 ms, and 1500 ms backoff windows on 429/5xx responses.
- Caching: All read endpoints use `next: { revalidate: 600 }` for ISR.
- Attribution: All downstream surfaces must retain “Data Source: Ember (CC BY 4.0)”.

These contracts keep the dashboard aligned with Ember's official datasets while providing a stable interface for React components and Playwright/Vitest smoke tests.
