const appUrl = process.env.NEXT_PUBLIC_EARTH_ENGINE_APP_URL;

export default function EarthPage() {
  const missingUrl = !appUrl;

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-16">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-gray-400">Sri Lanka</p>
          <h1 className="text-3xl font-semibold text-white">Launch the Google Earth Engine App</h1>
          <p className="max-w-2xl text-sm text-gray-400">
            The FluxCast team maintains a published Google Earth Engine App that highlights Sri Lanka&apos;s district energy,
            night lights, elevation, population, and administrative boundaries. Use the button below to open it in a new
            browser tab for full-screen exploration.
          </p>
        </header>

        {missingUrl ? (
          <section className="space-y-4 rounded-3xl border border-white/10 bg-[#0A0A0A] p-8 shadow-[0_0_20px_rgba(56,189,248,0.12)]">
            <h2 className="text-xl font-semibold text-white">Publish the Earth Engine App</h2>
            <p className="text-sm text-gray-400">
              Set the <code className="rounded bg-white/10 px-1 py-0.5 text-xs">NEXT_PUBLIC_EARTH_ENGINE_APP_URL</code>{' '}
              environment variable to point at the deployed Earth Engine App (for example
              <span className="whitespace-nowrap"> https://users.earthengine.app/view/fluxcast-sri-lanka-energy</span>). Once
              defined, this page will render a launch button and the rest of the dashboard will link out automatically.
            </p>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-gray-400">
              <li>Deploy the script at <code className="rounded bg-white/10 px-1 py-0.5 text-xs">users/fluxcast-urban/sri_lanka_energy:dashboard</code>{' '}
                from the Earth Engine Code Editor.</li>
              <li>Publish it as an Earth Engine App with “Anyone with the link” access.</li>
              <li>Add the resulting URL to <code className="rounded bg-white/10 px-1 py-0.5 text-xs">apps/web/.env.local</code>{' '}
                and your production environment variables.</li>
            </ol>
            <p className="text-sm text-gray-400">
              Refer to <code className="rounded bg-white/10 px-1 py-0.5 text-xs">docs/earth-engine-embed.md</code> for detailed
              publishing and maintenance guidance.
            </p>
          </section>
        ) : (
          <section className="space-y-6 rounded-3xl border border-white/10 bg-[#0A0A0A] p-8 text-sm text-gray-400 shadow-[0_0_20px_rgba(56,189,248,0.12)]">
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-full border border-white/10 bg-[#38BDF8]/10 px-5 py-2 text-sm font-semibold text-white transition hover:border-[#38BDF8]/60 hover:bg-[#38BDF8]/20"
              >
                Open Earth Engine App
              </a>
              <span className="text-xs text-gray-500">Opens in a new tab with all interactive layers and export tools.</span>
            </div>
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-white">What&apos;s inside?</h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>Sentinel-2, VIIRS night lights, SRTM elevation &amp; hillshade, and WorldPop population density layers.</li>
                <li>Administrative boundaries and district energy choropleth overlays with legends and toggles.</li>
                <li>Time sliders, measurement utilities, basemap switcher, and quick export helpers.</li>
              </ul>
            </div>
            <p>
              Need to tweak the experience? Update the script at{' '}
              <code className="rounded bg-white/10 px-1 py-0.5 text-xs">users/fluxcast-urban/sri_lanka_energy:dashboard</code> and
              redeploy the Earth Engine App. See <code className="rounded bg-white/10 px-1 py-0.5 text-xs">docs/earth-engine-embed.md</code>{' '}
              for the workflow.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
