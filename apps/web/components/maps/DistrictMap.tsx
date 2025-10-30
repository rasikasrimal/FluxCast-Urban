'use client';

import mapboxgl from 'mapbox-gl';
import { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { createColorStops } from '@/lib/colors';
import { formatPercent, formatTWh } from '@/lib/formats';
import type { DistrictEnergyFeature } from '@/lib/types';
import { selectFeatures, selectSelectedId, useDistrictStore } from '@/stores/useDistrictStore';

type DistrictMapProps = {
  totalEnergy: number;
};

type HoverInfo = {
  feature: DistrictEnergyFeature;
  point: { x: number; y: number };
};

type UsageStatus = {
  locked: boolean;
  warn: boolean;
  remainingLoads: number | null;
};

const MAP_CENTER: [number, number] = [80.7718, 7.8731];
const MAP_ZOOM = 6.5;
const LIGHT_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
const DARK_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
const MAPBOX_USAGE_STORAGE_KEY = 'fc_mapbox_usage';
const MAPBOX_MONTHLY_FREE_LIMIT = 50000;
const MAPBOX_WARN_THRESHOLD = 0.85;

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

const SOURCE_ID = 'districts';
const FILL_LAYER_ID = 'district-fill';
const OUTLINE_LAYER_ID = 'district-outline';

function setMapInteractivity(map: mapboxgl.Map, locked: boolean) {
  if (locked) {
    map.scrollZoom.disable();
    map.boxZoom.disable();
    map.dragPan.disable();
    map.dragRotate.disable();
    map.keyboard?.disable?.();
    map.doubleClickZoom.disable();
    map.touchZoomRotate.disable();
    map.touchPitch?.disable?.();
  } else {
    map.scrollZoom.enable();
    map.boxZoom.enable();
    map.dragPan.enable();
    map.dragRotate.enable();
    map.keyboard?.enable?.();
    map.doubleClickZoom.enable();
    map.touchZoomRotate.enable();
    map.touchPitch?.enable?.();
  }
}

function getStyleForTheme(theme: 'light' | 'dark') {
  if (mapboxgl.accessToken) {
    return theme === 'dark' ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/light-v11';
  }
  return theme === 'dark' ? DARK_STYLE : LIGHT_STYLE;
}

  const OCEAN_COLOR = '#000000';

  function applyOceanColor(map: mapboxgl.Map) {
    const style = map.getStyle();
    if (style?.layers) {
      const backgroundLayer = style.layers.find((layer) => layer.type === 'background');
      if (backgroundLayer?.id) {
        try {
          map.setPaintProperty(backgroundLayer.id, 'background-color', OCEAN_COLOR);
        } catch (error) {
          console.warn('Failed to set background color', error);
        }
      }
    }

    const fillTargets = ['water', 'waterarea', 'ocean', 'water-shadow'];
    fillTargets.forEach((layerId) => {
      if (map.getLayer(layerId)) {
        try {
          map.setPaintProperty(layerId, 'fill-color', OCEAN_COLOR);
        } catch (error) {
          console.warn(`Failed to set fill color for ${layerId}`, error);
        }
      }
    });

    const lineTargets = ['waterway', 'waterway-shadow'];
    lineTargets.forEach((layerId) => {
      if (map.getLayer(layerId)) {
        try {
          map.setPaintProperty(layerId, 'line-color', OCEAN_COLOR);
        } catch (error) {
          console.warn(`Failed to set line color for ${layerId}`, error);
        }
      }
    });
  }

  function applyAtmospherics(map: mapboxgl.Map) {
    try {
      map.setFog({
        color: OCEAN_COLOR,
        'high-color': OCEAN_COLOR,
        'space-color': OCEAN_COLOR,
        'horizon-blend': 0.0,
        'star-intensity': 0.0,
      });
    } catch (error) {
      console.warn('Failed to set fog', error);
    }
    try {
      map.setLight({ color: '#ffffff', intensity: 0 });
    } catch (error) {
      console.warn('Failed to set light', error);
    }
  }

  function toFeatureCollection(features: DistrictEnergyFeature[]) {
  return {
    type: 'FeatureCollection' as const,
    features,
  };
}

function runWhenStyleReady(map: mapboxgl.Map, callback: () => void) {
  if (map.isStyleLoaded()) {
    callback();
    return () => {};
  }

  const handler = () => {
    if (!map.isStyleLoaded()) {
      return;
    }
    map.off('styledata', handler);
    callback();
  };

  map.on('styledata', handler);
  return () => map.off('styledata', handler);
}

function getCurrentMonthKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function DistrictMap({ totalEnergy }: DistrictMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });
  const themeRef = useRef<'light' | 'dark'>(theme);
  const features = useDistrictStore(selectFeatures);
  const selectedId = useDistrictStore(selectSelectedId);
  const selectDistrict = useDistrictStore((state) => state.selectDistrict);
  const appliedThemeRef = useRef<'light' | 'dark' | null>(theme);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [usageStatus, setUsageStatus] = useState<UsageStatus>({ locked: false, warn: false, remainingLoads: null });
  const [mapAllowed, setMapAllowed] = useState(false);
  const [isLocked, setIsLocked] = useState(true);

  const energyRange = useMemo(() => {
    const values = features.map((feature) => feature.properties.energy_twh);
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 0;
    return { min, max };
  }, [features]);

  const colorStops = useMemo(() => createColorStops(energyRange.min, energyRange.max, 7), [energyRange]);

  const resetView = () => {
    if (!mapRef.current) return;
    mapRef.current.flyTo({ center: MAP_CENTER, zoom: MAP_ZOOM, essential: true });
  };

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const now = new Date();
    const monthKey = getCurrentMonthKey(now);
    const raw = window.localStorage.getItem(MAPBOX_USAGE_STORAGE_KEY);
    let record: { month: string; count: number } | null = null;

    if (raw) {
      try {
        record = JSON.parse(raw) as { month: string; count: number };
      } catch {
        record = null;
      }
    }

    if (!record || record.month !== monthKey) {
      record = { month: monthKey, count: 0 };
    }

    if (record.count >= MAPBOX_MONTHLY_FREE_LIMIT) {
      startTransition(() => {
        setUsageStatus({ locked: true, warn: true, remainingLoads: 0 });
      });
      return;
    }

    record.count += 1;
    window.localStorage.setItem(MAPBOX_USAGE_STORAGE_KEY, JSON.stringify(record));

    const warnThreshold = Math.floor(MAPBOX_MONTHLY_FREE_LIMIT * MAPBOX_WARN_THRESHOLD);
    startTransition(() => {
      setUsageStatus({
        locked: false,
        warn: record.count >= warnThreshold,
        remainingLoads: Math.max(MAPBOX_MONTHLY_FREE_LIMIT - record.count, 0),
      });
      setMapAllowed(true);
    });
  }, []);

  useEffect(() => {
    if (!mapAllowed || !containerRef.current || mapRef.current) {
      return;
    }

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: getStyleForTheme(themeRef.current),
      center: MAP_CENTER,
      zoom: MAP_ZOOM,
      attributionControl: false,
    });

    setMapInteractivity(map, true);

    mapRef.current = map;
    appliedThemeRef.current = themeRef.current;

    map.on('load', () => {
      applyOceanColor(map);
      applyAtmospherics(map);
      if (!map.getSource(SOURCE_ID)) {
        map.addSource(SOURCE_ID, {
          type: 'geojson',
          data: toFeatureCollection([]),
          promoteId: 'shapeISO',
        });
      }

      if (!map.getLayer(FILL_LAYER_ID)) {
        map.addLayer({
          id: FILL_LAYER_ID,
          type: 'fill',
          source: SOURCE_ID,
          paint: {
            'fill-color': ['interpolate', ['linear'], ['get', 'energy_twh'], 0, '#dbeafe', 1, '#1d4ed8'],
            'fill-opacity': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              0.95,
              ['boolean', ['feature-state', 'selected'], false],
              0.9,
              0.78,
            ],
          },
        });
      }

      if (!map.getLayer(OUTLINE_LAYER_ID)) {
        map.addLayer({
          id: OUTLINE_LAYER_ID,
          type: 'line',
          source: SOURCE_ID,
          paint: {
            'line-width': [
              'case',
              ['boolean', ['feature-state', 'selected'], false],
              2.2,
              ['boolean', ['feature-state', 'hover'], false],
              2,
              1,
            ],
            'line-color': '#1d4ed8',
          },
        });
      }

      map.on('mousemove', FILL_LAYER_ID, (event) => {
        map.getCanvas().style.cursor = 'pointer';
        const feature = event.features?.[0] as DistrictEnergyFeature | undefined;
        if (!feature || !feature.properties?.shapeISO) {
          setHoverInfo(null);
          return;
        }

        const iso = feature.properties.shapeISO;
        if (hoveredIdRef.current && hoveredIdRef.current !== iso) {
          map.setFeatureState({ source: SOURCE_ID, id: hoveredIdRef.current }, { hover: false });
        }

        hoveredIdRef.current = iso;
        map.setFeatureState({ source: SOURCE_ID, id: iso }, { hover: true });

        setHoverInfo({
          feature,
          point: { x: event.point.x, y: event.point.y },
        });
      });

      map.on('mouseleave', FILL_LAYER_ID, () => {
        map.getCanvas().style.cursor = '';
        if (hoveredIdRef.current) {
          map.setFeatureState({ source: SOURCE_ID, id: hoveredIdRef.current }, { hover: false });
        }
        hoveredIdRef.current = null;
        setHoverInfo(null);
      });

      map.on('click', FILL_LAYER_ID, (event) => {
        const feature = event.features?.[0] as DistrictEnergyFeature | undefined;
        if (!feature || !feature.properties?.shapeISO) {
          return;
        }
        const iso = feature.properties.shapeISO;
        selectDistrict(iso);
      });
    });

    const observer = new ResizeObserver(() => {
      map.resize();
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [mapAllowed, selectDistrict]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    if (!mapAllowed || !mapRef.current) {
      return;
    }
    setMapInteractivity(mapRef.current, isLocked);
  }, [isLocked, mapAllowed]);

  useEffect(() => {
    if (!mapAllowed || !mapRef.current) {
      return;
    }
    const map = mapRef.current;
    if (appliedThemeRef.current === theme) {
      return;
    }
    appliedThemeRef.current = theme;
    const style = getStyleForTheme(theme);
    map.setStyle(style);

    const handleStyleData = () => {
      applyOceanColor(map);
      applyAtmospherics(map);
      if (!map.getSource(SOURCE_ID)) {
        map.addSource(SOURCE_ID, {
          type: 'geojson',
          data: toFeatureCollection(features),
          promoteId: 'shapeISO',
        });
      }

      if (!map.getLayer(FILL_LAYER_ID)) {
        map.addLayer({
          id: FILL_LAYER_ID,
          type: 'fill',
          source: SOURCE_ID,
          paint: {
            'fill-color': ['interpolate', ['linear'], ['get', 'energy_twh'], ...colorStops.flat()],
            'fill-opacity': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              0.95,
              ['boolean', ['feature-state', 'selected'], false],
              0.9,
              0.78,
            ],
          },
        });
      }

      if (!map.getLayer(OUTLINE_LAYER_ID)) {
        map.addLayer({
          id: OUTLINE_LAYER_ID,
          type: 'line',
          source: SOURCE_ID,
          paint: {
            'line-width': [
              'case',
              ['boolean', ['feature-state', 'selected'], false],
              2.2,
              ['boolean', ['feature-state', 'hover'], false],
              2,
              1,
            ],
            'line-color': '#1d4ed8',
          },
        });
      }

      const hasSource = !!map.getSource(SOURCE_ID);
      if (hasSource && selectedIdRef.current) {
        map.setFeatureState({ source: SOURCE_ID, id: selectedIdRef.current }, { selected: true });
      }
      if (hasSource && hoveredIdRef.current) {
        map.setFeatureState({ source: SOURCE_ID, id: hoveredIdRef.current }, { hover: true });
      }
    };

    const cleanup = runWhenStyleReady(map, handleStyleData);
    return cleanup;
  }, [colorStops, features, mapAllowed, theme]);

  useEffect(() => {
    if (!mapAllowed || !mapRef.current || !features.length) {
      return;
    }
    const map = mapRef.current;
    const apply = () => {
      applyOceanColor(map);
      applyAtmospherics(map);
      const source = map.getSource(SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
      if (source) {
        source.setData(toFeatureCollection(features));
      }
      if (map.getLayer(FILL_LAYER_ID)) {
        map.setPaintProperty(
          FILL_LAYER_ID,
          'fill-color',
          ['interpolate', ['linear'], ['get', 'energy_twh'], ...colorStops.flat()],
        );
      }
    };

    const cleanup = runWhenStyleReady(map, apply);
    return cleanup;
  }, [colorStops, features, mapAllowed]);

  useEffect(() => {
    if (!mapAllowed || !mapRef.current || selectedIdRef.current === selectedId) {
      return;
    }
    const map = mapRef.current;
    const apply = () => {
      applyOceanColor(map);
      applyAtmospherics(map);
      const hasSource = !!map.getSource(SOURCE_ID);
      if (hasSource && selectedIdRef.current) {
        map.setFeatureState({ source: SOURCE_ID, id: selectedIdRef.current }, { selected: false });
      }
      if (hasSource && selectedId) {
        map.setFeatureState({ source: SOURCE_ID, id: selectedId }, { selected: true });
      }
      selectedIdRef.current = selectedId ?? null;
    };

    const cleanup = runWhenStyleReady(map, apply);
    return cleanup;
  }, [mapAllowed, selectedId]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (event: MediaQueryListEvent) => {
      const next = event.matches ? 'dark' : 'light';
      themeRef.current = next;
      setTheme(next);
    };
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  const tooltip = useMemo(() => {
    if (!hoverInfo || !totalEnergy || !features.length) {
      return null;
    }
    const { feature, point } = hoverInfo;
    const value = feature.properties.energy_twh;
    const share = (value / totalEnergy) * 100;
    return (
      <div
        style={{ left: point.x + 16, top: point.y + 16 }}
        className="pointer-events-none absolute z-10 w-56 rounded-xl border border-white/15 bg-black/80 p-3 text-xs text-white shadow-[0_0_18px_rgba(59,130,246,0.25)] backdrop-blur"
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white">{feature.properties.shapeName}</p>
        <p className="mt-1 text-sm font-semibold text-white">{formatTWh(value)}</p>
        <p className="mt-1 text-[11px] text-white">Share: {formatPercent(share)}</p>
      </div>
    );
  }, [features.length, hoverInfo, totalEnergy]);

  return (
    <div className="relative h-full w-full bg-transparent">
      <div ref={containerRef} className="absolute inset-0" />
      {tooltip}
      {!features.length && !usageStatus.locked ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black/75 text-sm text-white backdrop-blur">
          Loading map…
        </div>
      ) : null}
      {usageStatus.warn && !usageStatus.locked ? (
        <div className="pointer-events-none absolute right-4 top-4 z-20 max-w-xs rounded-lg border border-amber-300/60 bg-black/80 px-3 py-2 text-xs text-amber-200 shadow-[0_0_18px_rgba(250,204,21,0.35)] backdrop-blur">
          Approaching monthly Mapbox free-tier limit
          {typeof usageStatus.remainingLoads === 'number' ? ` (${usageStatus.remainingLoads} map views remaining)` : ''}.
        </div>
      ) : null}
      {usageStatus.locked ? (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/85 px-6 text-center text-sm text-white backdrop-blur">
          <p className="font-semibold text-white">Map temporarily unavailable</p>
          <p className="max-w-sm text-white">
            Mapbox usage for this month has reached the free-tier allowance. Mapping is paused to avoid extra costs. It will automatically resume once the quota resets.
          </p>
          <p className="text-xs text-white">Try again later or upgrade the Mapbox plan.</p>
        </div>
      ) : null}
      <div className="absolute right-4 top-4 z-10 flex flex-col gap-3">
        <div className="flex flex-col gap-1 rounded-2xl bg-black/60 px-3 py-2 text-[11px] text-white backdrop-blur transition-colors duration-300">
          <span className="font-semibold uppercase tracking-[0.22em] text-white">Energy Scale</span>
          <div className="mt-1 flex items-center gap-2">
            <div className="flex h-2 w-32 overflow-hidden rounded-full">
              {colorStops.map(([value, color], index) => (
                <span
                  key={`stop-${value}-${index}`}
                  style={{ background: color, width: `${100 / colorStops.length}%` }}
                  className="h-full"
                />
              ))}
            </div>
            <span className="tabular-nums text-white">{formatTWh(energyRange.min)}</span>
            <span className="tabular-nums text-white">{formatTWh(energyRange.max)}</span>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={resetView}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            aria-label="Reset map view"
            title="Reset map view"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4.5 4.5v5h5M19.5 19.5v-5h-5M5 13a7 7 0 0112.124-4.95L19.5 11.5M19 11a7 7 0 01-12.124 4.95L4.5 12.5"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setIsLocked((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            aria-pressed={!isLocked}
            aria-label={isLocked ? 'Unlock map interactions' : 'Lock map interactions'}
            title={isLocked ? 'Unlock map interactions' : 'Lock map interactions'}
          >
            {isLocked ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 10.5V7.5a4.5 4.5 0 10-9 0v3m9 0h.75A2.25 2.25 0 0118.75 12.75v6A2.25 2.25 0 0116.5 21h-9A2.25 2.25 0 015.25 18.75v-6A2.25 2.25 0 017.5 10.5h9z"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8.25 10.5V6a3.75 3.75 0 117.33 1.438m.92 3.062h.77A2.25 2.25 0 0119.5 13.25v6A2.25 2.25 0 0117.25 21.5H6.75A2.25 2.25 0 014.5 19.25v-6A2.25 2.25 0 016.75 10.5h6.5"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}









