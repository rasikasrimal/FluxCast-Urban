# FluxCast Urban — Overview / Introduction

Project summary
- FluxCast Urban is a Next.js 16 + TypeScript web dashboard that visualizes real‑time and forecasted city energy demand, with district‑level views, uncertainty bands, and scenario simulations powered by an analytics backend (R/Plumber).

Objectives and goals
- Surface current load and short‑term forecasts with 80/95% intervals.
- Provide spatial heatmaps and district trends to support planning decisions.
- Enable “what‑if” scenario simulations and track model versions/accuracy.

Scope
- Included: Web UI (Next.js 16), API proxy routes, ETL worker stub, shared UI primitives, Tailwind‑based design system.
- Excluded: Analytics model training/scoring (R Plumber service), persistent databases, and infrastructure provisioning (IaC).

Target users
- City analysts and planners, energy operations teams, data scientists validating models.

Primary KPIs
- Forecast MAE/MAPE by district, nowcast freshness, data latency, dashboard TTI (<2s on broadband), and uptime of upstream analytics API.
