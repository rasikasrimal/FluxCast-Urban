# FluxCast Urban â€” Overview / Introduction

Project summary
- FluxCast Urban is a Next.js 16 + TypeScript web dashboard that visualizes realâ€‘time and forecasted city energy demand, with districtâ€‘level views, uncertainty bands, and scenario simulations powered by an analytics backend (R/Plumber).

Objectives and goals
- Surface current load and shortâ€‘term forecasts with 80/95% intervals.
- Provide spatial heatmaps and district trends to support planning decisions.
- Enable â€œwhatâ€‘ifâ€ scenario simulations and track model versions/accuracy.

Scope
- Included: Web UI (Next.js 16), API proxy routes, ETL worker stub, shared UI primitives, Tailwindâ€‘based design system.
- Excluded: Analytics model training/scoring (R Plumber service), persistent databases, and infrastructure provisioning (IaC).

Target users
- City analysts and planners, energy operations teams, data scientists validating models.

Primary KPIs
- Forecast MAE/MAPE by district, nowcast freshness, data latency, dashboard TTI (<2s on broadband), and uptime of upstream analytics API.


What changed recently
- Visual style: All panels and tables now inherit dark-surface variables; grey text replaced with pure white; energy accents use blue `#38BDF8`. Helvetica (Apple) is preferred where available.
- Map: Ocean and fog/light are flattened to pure black to blend with the app. The map panel removes borders/glows and clips tiles to rounded corners.
- Map controls: New icon-only controls at top-right:
  - Lock/Unlock — toggles panning/zooming (locked by default).
  - Reset — returns the camera to Sri Lanka at the default zoom.
- Tables: `/districts`, `/scenarios`, and `/models` use the same dark table style; sorting added to the first two.
- Leaderboard: Top-5 bars scale relative to the max district; labels still show share of total.
