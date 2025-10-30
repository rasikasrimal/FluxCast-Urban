'use client';

import { useMemo } from 'react';

const DEFAULT_EARTH_APP_URL =
  'https://code.earthengine.google.com/?scriptPath=users/fluxcast-urban/sri_lanka_energy:dashboard';

export default function EarthPage() {
  const appUrl = useMemo(
    () => process.env.NEXT_PUBLIC_EARTH_ENGINE_APP_URL ?? DEFAULT_EARTH_APP_URL,
    [],
  );

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-6 py-10">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-gray-400">
            Sri Lanka
          </p>
          <h1 className="text-3xl font-semibold text-white">Google Earth Engine Explorer</h1>
          <p className="max-w-3xl text-sm text-gray-400">
            This page embeds our Google Earth Engine experience focused on Sri Lanka. Use the layer controls inside the
            embedded app to toggle Sentinel-2, VIIRS night lights, elevation, population density, administrative
            boundaries, and district energy overlays. Time presets, measurement tools, export actions, and reset buttons
            are all available from the Earth Engine interface.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:border-[#38BDF8]/60 hover:bg-[#38BDF8]/20"
            >
              Open full Earth Engine view
            </a>
            <span className="text-xs text-gray-500">
              If the embed below does not load, use the button to launch the experience directly in a new tab.
            </span>
          </div>
        </header>

        <section className="flex-1 overflow-hidden rounded-3xl border border-white/10 bg-[#0A0A0A] shadow-[0_0_25px_rgba(56,189,248,0.15)]">
          <iframe
            src={appUrl}
            title="Sri Lanka Google Earth Engine Explorer"
            className="h-[80vh] w-full"
            allowFullScreen
          />
        </section>

        <footer className="rounded-3xl border border-white/10 bg-[#0A0A0A] p-6 text-sm text-gray-400">
          <p className="mb-3 font-semibold text-white">Need to update the data?</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              The embedded application URL can be overridden by setting{' '}
              <code className="rounded bg-white/10 px-1 py-0.5 text-xs">NEXT_PUBLIC_EARTH_ENGINE_APP_URL</code> in the
              web app environment.
            </li>
            <li>
              See <code className="rounded bg-white/10 px-1 py-0.5 text-xs">docs/earth-engine-embed.md</code> for full
              instructions on maintaining the Google Earth Engine workspace, updating date ranges, and publishing
              refreshed layers.
            </li>
          </ul>
        </footer>
      </div>
    </main>
  );
}
