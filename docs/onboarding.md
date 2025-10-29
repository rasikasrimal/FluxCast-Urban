# Onboarding Checklist

1. Install **Node.js 20.9+** and `pnpm` 9.x (Next.js 16 will refuse older runtimes).
2. Run `pnpm install` from the repo root to hydrate every workspace.
3. Copy `configs/secrets.example.yaml` to your environment file.
4. Start the web app with `pnpm --filter @fluxcast/web dev` — Turbopack and Cache Components are enabled by default.
