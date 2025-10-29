# Testing Strategy

Scope
- Unit tests for utilities and data transforms (e.g., KPI derivations in `lib/energy.ts`).
- Integration tests for API routes (`/api/forecast`, `/api/scenario`).
- Visual/manual checks for charts and maps until automated VRT is added.

Tools
- Vitest 2.x for unit/integration tests.
- ESLint 9.x with Next config.

Commands
- `pnpm --filter @fluxcast/web test` (add tests under `apps/web/__tests__`)
- `pnpm --filter @fluxcast/web lint`

Known gaps
- No test suites are committed yet. Start with:
  - Parsing/derivation tests for `getEnergySnapshot`.
  - API route contract tests for `/api/forecast` with and without `ANALYTICS_API_URL`.

Coverage goals
- 70% lines for utility modules, critical API routes covered.

