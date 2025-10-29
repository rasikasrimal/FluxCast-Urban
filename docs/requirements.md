# Requirements

Functional requirements
- Display current energy demand and 24h forecast per district.
- Render uncertainty intervals (80% / 95%) on charts.
- Provide scenario submission and show queued status.
- List model registry entries with basic metrics.
- Health endpoint for monitoring.

Non-functional requirements
- Performance: initial dashboard TTI < 2s on broadband; API TTFB < 300ms (excluding upstream latency).
- Scalability: SSR safe; proxy routes can be horizontally scaled; caching via Next revalidate hints.
- Reliability: graceful fallbacks when upstream is down (stub data in development; meaningful errors in prod).
- Security: no secrets exposed to the client; use server route handlers for upstream access.
- Usability: responsive layouts; accessible focus states; clear typography.

Hardware/Software requirements
- Node.js 20.9+ (per Next.js 16 engine requirement)
- pnpm 9.x
- Optional: R runtime and Plumber server for analytics backend

