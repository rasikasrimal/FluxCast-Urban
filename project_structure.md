~~~
fluxcast-urban/
├── apps/
│   ├── web/                         # Next.js 16 + TS + Tailwind + shadcn
│   │   ├── app/                     # App Router pages and route handlers
│   │   ├── components/              # UI and data viz (Plotly, Mapbox)
│   │   ├── features/                # dashboard, districts, scenarios, models
│   │   ├── lib/                     # api client, sockets, utils
│   │   ├── styles/
│   │   ├── public/
│   │   ├── next.config.mjs
│   │   ├── tailwind.config.ts
│   │   ├── postcss.config.js
│   │   └── package.json
│   │
│   ├── r-analytics/                 # R Plumber service for training, scoring
│   │   ├── plumber.R                # router bootstrap
│   │   ├── R/
│   │   │   ├── data_access.R        # DBI, queries, feature views
│   │   │   ├── features.R           # FE, lags, calendars, Fourier terms
│   │   │   ├── modeling_bayes.R     # brms hierarchical models
│   │   │   ├── modeling_prophet.R   # short horizon
│   │   │   ├── causal.R             # CausalImpact routines
│   │   │   ├── scoring.R            # intervals, schema contracts
│   │   │   └── utils.R
│   │   ├── models/                  # pins or vetiver artifacts
│   │   ├── renv.lock
│   │   ├── DESCRIPTION
│   │   └── Dockerfile
│   │
│   └── etl-worker/                  # Node.js worker for ETL and retraining
│       ├── src/
│       │   ├── jobs/fetch_weather.ts
│       │   ├── jobs/fetch_mobility.ts
│       │   ├── jobs/fetch_meters.ts
│       │   ├── jobs/feature_build.ts
│       │   ├── jobs/retrain_models.ts
│       │   ├── queue.ts             # BullMQ or Agenda
│       │   ├── db.ts
│       │   └── config.ts
│       ├── package.json
│       └── tsconfig.json
│
├── packages/
│   ├── ui/                          # shared React primitives and charts
│   │   ├── src/
│   │   │   ├── primitives/          # button, input, dialog, sheet
│   │   │   ├── patterns/            # table, toolbar, empty states
│   │   │   └── index.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   ├── config/                      # shared ESLint and TS configs
│   │   ├── eslint/
│   │   ├── tsconfig/
│   │   └── package.json
│   └── tsconfig/
│       ├── base.json
│       ├── nextjs.json
│       └── package.json
│
├── db/
│   ├── migrations/                  # SQL migrations
│   └── seed/                        # districts, sample meters, holidays
│
├── data/                            # metadata and pointers only
│   ├── schemas/                     # dataset contracts
│   └── README.md
│
├── models/                          # registry metadata, not binaries
│   ├── registry/                    # version, metrics, artifact URIs
│   └── README.md
│
├── configs/
│   ├── app.yaml                     # service ports, toggles
│   ├── logging.yaml                 # JSON logging levels
│   └── secrets.example.yaml         # env template only
│
├── docs/
│   ├── overview.md                  # one page product and goals
│   ├── architecture.md              # system diagram and dataflow
│   ├── api.md                       # external contracts for web <-> R
│   ├── runbook.md                   # deploy, backups, on-call checks
│   └── onboarding.md                # how to run locally
│
├── tools/
│   ├── scripts/
│   │   ├── load_sample_data.sh
│   │   ├── run_migrations.sh
│   │   ├── validate_data.py         # optional checks
│   │   └── smoke_tests.sh
│   └── actions/
│       └── setup/action.yml         # reusable CI setup
│
├── infra/
│   ├── docker/
│   │   ├── web.Dockerfile
│   │   ├── r.Dockerfile
│   │   ├── worker.Dockerfile
│   │   └── docker-compose.dev.yml
│   └── nginx/
│       └── nginx.conf               # reverse proxy and TLS
│
├── .github/
│   └── workflows/
│       ├── ci.yml                   # lint, type, test, build
│       ├── release.yml              # tagged release pipeline
│       └── security.yml             # basic SCA
│
├── .devcontainer/
│   ├── devcontainer.json
│   └── Dockerfile
│
├── Makefile                         # up, down, seed, train, forecast
├── package.json                     # workspaces with pnpm
├── pnpm-workspace.yaml
├── .pre-commit-config.yaml
├── .gitignore
├── README.md
└── LICENSE
