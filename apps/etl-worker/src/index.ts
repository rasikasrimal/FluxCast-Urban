import { bootstrapQueues } from './queue';
import { runBackfillCkan } from './jobs/backfillCkan';
import { runPullElectricity } from './jobs/pullElectricity';
import { runPullWeather } from './jobs/pullWeather';

type Job = () => Promise<void>;

const COMMANDS: Record<string, Job> = {
  worker: bootstrapQueues,
  'backfill-ckan': runBackfillCkan,
  'pull-electricity': runPullElectricity,
  'pull-weather': runPullWeather,
};

async function main() {
  const command = process.argv[2] ?? 'worker';
  const job = COMMANDS[command];
  if (!job) {
    console.error(`Unknown command "${command}". Supported: ${Object.keys(COMMANDS).join(', ')}`);
    process.exitCode = 1;
    return;
  }
  await job();
  if (command !== 'worker') {
    console.log(`[etl-worker] completed ${command}`);
  } else {
    console.log('[etl-worker] scheduled recurring jobs');
  }
}

void main();
