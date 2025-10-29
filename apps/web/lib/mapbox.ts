export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

export function isMapboxConfigured() {
  return MAPBOX_TOKEN.length > 0;
}
