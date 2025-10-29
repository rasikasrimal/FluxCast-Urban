# Testing Strategy

Scope
- Unit tests for utilities and data transforms (e.g., deterministic energy assignment and formatting helpers).
- Integration tests for `/api/districts` to ensure the GeoJSON is served successfully.
- Visual/manual checks for the D3 choropleth and scenario tables until automated VRT is added.

Tools
- Vitest 2.x for unit/integration tests.
- ESLint 9.x with Next config.

Commands
- `pnpm --filter @fluxcast/web test` (add tests under `apps/web/__tests__`)
- `pnpm --filter @fluxcast/web lint`

Known gaps
- GeoJSON route lacks automated tests.
- Scenario simulator logic relies on deterministic hashing—add regression tests when behaviour evolves.

Coverage goals
- 70% lines for utility modules, especially data providers and scenario calculations.
