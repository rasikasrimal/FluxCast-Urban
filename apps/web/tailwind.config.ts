import type { Config } from 'tailwindcss';
import sharedConfig from '@fluxcast/config/tailwind';

const config: Config = {
  presets: [sharedConfig],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
};

export default config;
