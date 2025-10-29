export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
export const MAPBOX_STYLE = 'mapbox://styles/mapbox/light-v11';

export function isMapboxAvailable(): boolean {
  return typeof window !== 'undefined' && MAPBOX_TOKEN.length > 0;
}

export async function loadMapboxGL() {
  const mapbox = await import('mapbox-gl');
  if (!mapbox.default.accessToken) {
    mapbox.default.accessToken = MAPBOX_TOKEN;
  }
  return mapbox.default;
}
