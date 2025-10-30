# Google Earth Engine Sri Lanka Explorer

This note documents how to keep the `/earth` experience in sync with the FluxCast dashboard. The route simply embeds a
shareable Google Earth Engine web app or Code Editor script URL. Everything below assumes you are signed into Earth
Engine with an account that has access to the required datasets.

## 1. Create or update the Earth Engine workspace

1. Open the [Google Earth Engine Code Editor](https://code.earthengine.google.com/) and create a new script named
   `SriLanka_Energy_Explorer` in a shared repository for the team.
2. Paste the script from [`docs/earth-engine-script.js`](./earth-engine-script.js) into the editor. The script defines:
   - Sentinel-2, VIIRS, SRTM elevation, WorldPop population density, GAUL administrative boundaries, and an optional
     district energy choropleth layer (toggle via the `DISTRICT_ENERGY_ASSET` constant).
   - Layer toggles with mini legends for every dataset.
   - A time slider with "Last 30 days", "Last 12 months", and "Custom" presets that feed Sentinel-2 and VIIRS.
   - Measurement tools for distance and area, an export button for PNG snapshots plus the current viewport footprint as
     GeoJSON, a reset-to-Sri-Lanka shortcut, and base map choices (satellite, terrain, road).
3. Update the optional constants near the top of the script:
   - `DISTRICT_ENERGY_ASSET` should point to the Earth Engine asset id for our district-level energy features. The asset
     should expose an `energy_twh` property used in the choropleth.
   - `DEFAULT_S2_DAYS` and `DEFAULT_VIIRS_MONTHS` can be tuned if you want different default date windows.
4. Click **Run** to confirm the controls render correctly. The map will be clamped to the Sri Lanka bounds
   `[[79.35, 5.4], [82.15, 10.1]]` with the camera centered at latitude `7.8731`, longitude `80.7718` and a pitch/bearing
   of `0`.

## 2. Publish and capture the shareable URL

1. Inside the Code Editor, select **Apps → Create deployment**. Use the default cloud project or the one the team shares.
2. Provide `Sri Lanka Explorer` for the title and mark the app as **Anyone with the link** (no sign-in required).
3. Publish the app and copy the generated URL (for example
   `https://users.earthengine.app/view/fluxcast-sri-lanka-explorer`).
4. Update the web client environment by setting
   `NEXT_PUBLIC_EARTH_ENGINE_APP_URL=https://users.earthengine.app/view/fluxcast-sri-lanka-explorer`.
   - For local development, add it to `apps/web/.env.local`.
   - For production, store it in the hosting platform's environment settings.

The `/earth` route and the "Open in Google Earth" button will automatically read the new URL and use it for both the
embedded iframe and the "Open full Earth Engine view" action.

## 3. Adjusting date ranges and layers

- **Sentinel-2** – change `DEFAULT_S2_DAYS` (default `30`) to adjust the "Last 30 days" window. The time slider presets
  rely on this constant. You can also update the slider's minimum/maximum values by editing the
  `createTimeControls` function in the script.
- **VIIRS night lights** – change `DEFAULT_VIIRS_MONTHS` (default `12`) to shift the "Last 12 months" window.
- **Nightly/Sentinel custom ranges** – use the "Custom" preset in the panel to pick arbitrary start/end dates. The map
  waits for 400 ms after you stop sliding before it requests new imagery to avoid spamming the servers.
- **Legends and palettes** – each layer defines its legend ramp in `LEGENDS`. Update the hex colors to match any new
  styling requirements. The UI regenerates automatically when you rerun the script.
- **District energy choropleth** – supply an asset and, if desired, edit the `ENERGY_BREAKS` array to tweak the class
  breaks shown in the legend. Setting `DISTRICT_ENERGY_ASSET` to `null` hides the layer entirely.

## 4. Export workflows

- **PNG snapshot** – the "Export PNG" button uses `getThumbURL` to download the currently visible layer at the active
  zoom level, respecting the Sri Lanka bounds. A new browser tab will open with the rendered PNG.
- **GeoJSON footprint** – the "Export Viewport" action serializes the current map bounds into a GeoJSON polygon and opens
  [geojson.io](https://geojson.io) with the geometry preloaded. Save the footprint locally from that site.

## 5. Troubleshooting

- If the iframe is blank, ensure the published app allows anonymous access and that the host running the dashboard can
  reach `users.earthengine.app` domains.
- If layers are missing, confirm the corresponding asset ids still exist and that the user publishing the app has access.
- Remember to click **Deploy** again after making changes in the Code Editor; otherwise the embed continues to serve the
  previous build.

With these steps the FluxCast dashboard stays linked to a rich Google Earth Engine exploration surface tailored to Sri
Lanka.
