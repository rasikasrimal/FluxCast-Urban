# Project Structure

The FluxCast Urban repository groups the web dashboard, R analytics services, shared UI packages, and supporting infrastructure. The high-level layout looks like this:

```text
fluxcast-urban/
|-- apps/
|   |-- web/                       # Next.js 16 + TypeScript + Tailwind + shadcn
|   |   |-- app/                   # App Router pages and route handlers
|   |   |-- components/            # UI and data visualisations (Plotly, Mapbox)
|   |   |-- features/              # Dashboard, districts, scenarios, models
|   |   |-- lib/                   # API clients, sockets, utilities
|   |   |-- styles/
|   |   |-- public/
|   |   |-- next.config.mjs
|   |   |-- tailwind.config.ts
|   |   |-- postcss.config.js
|   |   \-- package.json
|   \-- r-analytics/               # R Plumber services for training and scoring
|       |-- plumber.R              # Router bootstrap
|       |-- R/
|       |   |-- data_access.R      # DBI queries and feature views
|       |   |-- features.R         # Feature engineering, lags, calendar terms
|       |   |-- modeling_bayes.R   # brms hierarchical models
|       |   |-- modeling_prophet.R # Short-horizon forecasts
|       |   |-- causal.R           # CausalImpact routines
|       |   \-- scoring.R          # Interval computation and schema contracts
|       |-- models/               # Pins or vetiver artifacts
|       |-- renv.lock
|       |-- DESCRIPTION
|       \-- Dockerfile
|-- etl-worker/                   # Node.js worker for ETL and retraining
|   |-- src/
|   |   |-- jobs/fetch_weather.ts
|   |   |-- jobs/fetch_mobility.ts
|   |   |-- jobs/fetch_meters.ts
|   |   |-- jobs/feature_build.ts
|   |   |-- jobs/retrain_models.ts
|   |   |-- queue.ts              # BullMQ or Agenda orchestration
|   |   |-- db.ts
|   |   \-- config.ts
|   |-- package.json
|   \-- tsconfig.json
|-- packages/
|   |-- ui/                        # Shared React primitives and charts
|   |   |-- src/
|   |   |   |-- primitives/        # Button, input, dialog, sheet
|   |   |   \-- patterns/          # Table, toolbar, empty states
|   |   |-- index.ts
|   |   |-- tailwind.config.ts
|   |   \-- package.json
|   \-- config/                    # Shared ESLint and TypeScript configs
|       |-- eslint/
|       |-- tsconfig/
|       \-- package.json
|-- tsconfig/
|   |-- base.json
|   |-- nextjs.json
|   \-- package.json
|-- db/
|   |-- migrations/                # SQL migrations
|   \-- seed/                      # Districts, sample meters, holidays
|-- data/                          # Metadata and dataset pointers
|   |-- schemas/                   # Dataset contracts
|   \-- README.md
|-- models/                        # Registry metadata (not binaries)
|   |-- registry/                  # Version, metrics, artifact URIs
|   \-- README.md
|-- configs/
|   |-- app.yaml                   # Service ports and toggles
|   |-- logging.yaml               # JSON logging levels
|   \-- secrets.example.yaml       # Environment template
|-- docs/
|   |-- overview.md                # Product context and goals
|   |-- architecture.md            # System diagrams and data flow
|   |-- api.md                     # Web-to-R contracts
|   |-- runbook.md                 # Deployment and troubleshooting
|   \-- onboarding.md              # Local setup guide
|-- tools/
|   |-- scripts/
|   |   |-- load_sample_data.sh
|   |   |-- run_migrations.sh
|   |   |-- validate_data.py       # Optional checks
|   |   \-- smoke_tests.sh
|   \-- actions/
|       \-- setup/action.yml       # Reusable CI setup
|-- infra/
|   |-- docker/
|   |   |-- web.Dockerfile
|   |   |-- r.Dockerfile
|   |   |-- worker.Dockerfile
|   |   \-- docker-compose.dev.yml
|   \-- nginx/
|       \-- nginx.conf             # Reverse proxy and TLS
|-- .github/
|   \-- workflows/
|       |-- ci.yml                 # Lint, type-check, test, build
|       |-- release.yml            # Tagged release pipeline
|       \-- security.yml           # Basic SCA jobs
|-- .devcontainer/
|   |-- devcontainer.json
|   \-- Dockerfile
|-- Makefile                       # up, down, seed, train, forecast targets
|-- package.json                   # pnpm workspaces root
|-- pnpm-workspace.yaml
|-- .pre-commit-config.yaml
|-- .gitignore
|-- README.md
\-- LICENSE
```
