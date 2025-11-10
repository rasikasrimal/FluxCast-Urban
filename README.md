# FluxCast Urban Frontend

[FluxCast Urban](https://flux-cast.vercel.app/) is a real-time energy intelligence dashboard that presents district-level demand, climate signals, and forecasting insights derived from R analytics services. Built with Next.js 16 (App Router + Turbopack), Tailwind CSS, Plotly/D3 visualizations, and Zustand stores, the frontend streams nowcasts, surfaces uncertainty-aware forecast bands, overlays spatial heatmaps on interactive Mapbox/D3 basemaps, and provides scenario simulation controls tailored to analysts, city planners, and sustainability teams.

![FluxCast Urban dashboard](./image.png)

The application ships with shared UI primitives in `packages/ui`, consolidates application-specific helpers in `apps/web/features`, and keeps data contracts simple through internal API routes that serve GeoBoundaries-derived GeoJSON plus model output. Follow the documented guidelines in `docs/` to match the visual rhythm, accessibility, and performance expectations that keep FluxCast Urban responsive, accessible, and consistent across dashboards.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Framework | Next.js 16 (App Router, React Compiler, Turbopack) |
| Styling | Tailwind CSS 3, `@tailwindcss/forms`, shadcn/ui, Radix |
| Charts & Maps | Plotly.js, D3.js, Mapbox GL (proxied) |
| State | Zustand 5 with lightweight stores |
| Data Fetching | Server Components, Server Actions, and WebSocket streams |
| Tooling | pnpm workspace, TypeScript 5, ESLint, Vitest, Playwright |
