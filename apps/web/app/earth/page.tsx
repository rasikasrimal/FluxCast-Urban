const appUrl = process.env.NEXT_PUBLIC_EARTH_ENGINE_APP_URL;

export default function EarthPage() {
  const hasApp = Boolean(appUrl);

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-gray-400">Sri Lanka</p>
          <h1 className="text-3xl font-semibold text-white">Earth Engine Explorer</h1>
          <p className="max-w-2xl text-sm text-gray-400">
            Launch the published Google Earth Engine App in a dedicated tab to explore Sri Lanka&apos;s satellite layers, trend
            analysis, and export tools.
          </p>
        </header>

        {hasApp ? (
          <section className="space-y-4 rounded-3xl border border-white/10 bg-[#0A0A0A] p-8 shadow-[0_0_20px_rgba(56,189,248,0.12)]">
            <a
              href={appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-full bg-[#38BDF8] px-6 py-3 text-sm font-semibold text-black transition hover:bg-[#0EA5E9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              Launch the Google Earth Engine App
            </a>
            <p className="text-xs text-gray-500">Opens in a new tab. Share the same link via <code className="rounded bg-white/10 px-1 py-0.5 text-[10px]">NEXT_PUBLIC_EARTH_ENGINE_APP_URL</code>.</p>
          </section>
        ) : (
          <section className="space-y-4 rounded-3xl border border-white/10 bg-[#0A0A0A] p-8 shadow-[0_0_20px_rgba(56,189,248,0.12)]">
            <h2 className="text-lg font-semibold text-white">Configure the Earth Engine link</h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-gray-400">
              <li>Publish <code className="rounded bg-white/10 px-1 py-0.5 text-xs">users/fluxcast-urban/sri_lanka_energy:dashboard</code> as an Earth Engine App (share with “Anyone with the link”).</li>
              <li>Copy the public App URL (e.g. <span className="whitespace-nowrap">https://users.earthengine.app/view/fluxcast-sri-lanka-energy</span>).</li>
              <li>Set <code className="rounded bg-white/10 px-1 py-0.5 text-xs">NEXT_PUBLIC_EARTH_ENGINE_APP_URL</code> locally and in production, then reload this page.</li>
            </ol>
            <p className="text-xs text-gray-500">
              See <code className="rounded bg-white/10 px-1 py-0.5 text-[10px]">docs/earth-engine-embed.md</code> for detailed publishing guidance.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
