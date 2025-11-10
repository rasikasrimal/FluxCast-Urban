# FluxCast Urban Frontend

[FluxCast Urban](https://flux-cast.vercel.app/) is a real-time energy intelligence dashboard that presents district-level demand, climate signals, and forecasting insights derived from R analytics services. Built with Next.js 16 (App Router + Turbopack), Tailwind CSS, Plotly/D3 visualizations, and Zustand stores, the frontend streams nowcasts, surface uncertainty-aware forecast bands, overlays spatial heatmaps, and provides scenario simulation controls tailored to analysts, city planners, and sustainability teams.

The application ships with shared UI primitives in `packages/ui`, consolidates application-specific helpers in `apps/web/features`, and keeps data contracts simple through internal API routes that serve GeoBoundaries-derived GeoJSON plus model output. Follow the documented guidelines in `docs/` to match the visual rhythm, accessibility, and performance expectations that keep FluxCast Urban responsive, accessible, and consistent across dashboards.
