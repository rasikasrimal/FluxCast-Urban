# Google Earth Engine Sri Lanka App Playbook

This guide explains how to maintain the FluxCast Sri Lanka Earth Engine experience and keep the web dashboard wired to the published app URL. The dashboard never embeds the Code Editor directly; instead it links out to a deployed Earth Engine App so users can explore the map in a dedicated tab.

## 1. Publish (or refresh) the Earth Engine App

1. Open the [Google Earth Engine Code Editor](https://code.earthengine.google.com/).
2. Create a script at `users/fluxcast-urban/sri_lanka_energy:dashboard` and paste the contents of [`docs/earth-engine-script.js`](./earth-engine-script.js).
3. Click **Run** to confirm the night-time lights trend renders over Sri Lanka alongside the boundary overlay.
4. Deploy the script as an App via **Apps → Create deployment**. Use the metadata:
   - **Title:** FluxCast (or similar)
   - **Description:** FluxCast Urban
   - **Sharing:** Anyone with the link
5. After deployment, copy the public app URL. It will look like `https://users.earthengine.app/view/fluxcast-sri-lanka-energy`.

## 2. Wire the dashboard

1. Add the URL to your local environment by editing `apps/web/.env.local`:
   ```bash
   NEXT_PUBLIC_EARTH_ENGINE_APP_URL="https://users.earthengine.app/view/fluxcast-sri-lanka-energy"
   ```
2. Mirror the same variable in production (Vercel, Netlify, Render, etc.).
3. Redeploy the web client. The **Open in Earth Engine** button within the overview panel and the `/earth` helper route’s **Launch the Google Earth Engine App** action will now open the published app in a new tab. When the variable is missing, `/earth` shows a friendly checklist that explains how to deploy the app.

## 3. Night lights trend script highlights

The maintained script focuses on the DMSP-OLS night-time lights archive and computes a per-pixel linear trend across the 1992–2013 record. Key implementation details:

- Adds a `year` band measured as years since 1991 to enable regression against the `stable_lights` band.
- Clips every image to the Sri Lanka boundary from `FAO/GAUL_SIMPLIFIED_500m/2015/level0` before analysis.
- Applies `ee.Reducer.linearFit()` to extract slope (`scale`) and intercept (`offset`) images.
- Visualizes positive change in red, negative change in blue, and the intercept in green to highlight relative baseline brightness.

Modify the palette, geometry, or dataset in [`docs/earth-engine-script.js`](./earth-engine-script.js) and redeploy the App whenever new requirements appear.

## 4. REST API testing from Colab

Use [`docs/earth-engine-rest-colab.md`](./earth-engine-rest-colab.md) for a drop-in Colab cell that authenticates with the FluxCast service account and fetches a Sentinel-2 thumbnail through the Earth Engine REST API. The sample demonstrates:

- Creating a scoped `AuthorizedSession` with `google.oauth2.service_account` credentials.
- Listing assets within the public Sentinel-2 collection filtered by time range, bounds, and cloud percentage.
- Requesting a PNG thumbnail for the first match using the `getPixels` endpoint and displaying it inline.

> **Security note:** Never commit service account keys. In Colab, upload a throwaway key for testing and delete it afterwards. In production environments rely on Secret Manager or Workload Identity.

Following this workflow keeps the published Earth Engine App and the dashboard integration in sync without leaking credentials or depending on blocked Code Editor embeds.
