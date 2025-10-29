# Testing Strategy

Scope
- Unit tests for utilities and data transforms (e.g., demand resampling in `lib/demand.ts`).
- Integration tests for Ember proxy routes (`/api/ember/demand`, `/api/ember/generation`, `/api/ember/capacity`, `/api/ember/ci`).
- Visual/manual checks for charts and maps until automated VRT is added.

Tools
- Vitest 2.x for unit/integration tests.
- ESLint 9.x with Next config.

Commands
- `pnpm --filter @fluxcast/web test` (add tests under `apps/web/__tests__`)
- `pnpm --filter @fluxcast/web lint`

Known gaps
- No test suites are committed yet. Start with:
  - Ensuring the demand resampler stays monotonic under sparse monthly data.
  - API route contract tests for `/api/ember/demand` with missing keys and upstream error handling.

Coverage goals
- 70% lines for utility modules, critical API routes covered.

