import { bootstrapQueues } from './queue';

async function main() {
  await bootstrapQueues();
  console.log('ETL worker stub ready. Use `pnpm --filter @fluxcast/etl-worker dev` for local runs without Docker.');
}

void main();
