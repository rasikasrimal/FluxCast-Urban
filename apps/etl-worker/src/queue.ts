import { runPullElectricity } from './jobs/pullElectricity';
import { runPullWeather } from './jobs/pullWeather';

function schedule(name: string, intervalMs: number, job: () => Promise<void>) {
  const execute = async () => {
    try {
      await job();
    } catch (error) {
      console.error(`[queue:${name}] job failed`, error);
    }
  };
  void execute();
  setInterval(execute, intervalMs).unref();
}

export async function bootstrapQueues() {
  console.log('[queue] bootstrapping recurring jobs');
  schedule('pull-electricity', 60 * 60 * 1000, runPullElectricity);
  schedule('pull-weather', 60 * 60 * 1000, runPullWeather);
}
