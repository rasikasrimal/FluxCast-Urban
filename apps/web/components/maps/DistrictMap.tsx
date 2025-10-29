'use client';

import mapboxgl from 'mapbox-gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatPercent, formatTWh } from '@/lib/formats';
import type { DistrictEnergyFeature } from '@/lib/types';
import { selectFeatures, selectSelectedId, useDistrictStore } from '@/stores/useDistrictStore';

type ColorStop = [number, string];

type DistrictMapProps = {
  totalEnergy: number;
  colorStops: ColorStop[];
};

type HoverInfo = {
  feature: DistrictEnergyFeature;
  point: { x: number; y: number };
};

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

const SOURCE_ID = 'districts';
const FILL_LAYER_ID = 'district-fill';
const OUTLINE_LAYER_ID = 'district-outline';

const SL_BOUNDS: mapboxgl.LngLatBoundsLike = [
  [79.5, 5.7],
  [82.1, 10.1],
];

const NO_BASEMAP_STYLE: mapboxgl.Style = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': 'rgba(0,0,0,0)' },
    },
  ],
};

function toFeatureCollection(features: DistrictEnergyFeature[]) {
  return {
    type: 'FeatureCollection' as const,
    features,
  };
}

export default function DistrictMap({ totalEnergy, colorStops }: DistrictMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const pendingSelectedIdRef = useRef<string | null>(null);
  const colorStopsRef = useRef<ColorStop[]>(colorStops);
  const featuresRef = useRef<DistrictEnergyFeature[]>([]);
  const [isMapReady, setIsMapReady] = useState(false);
  const features = useDistrictStore(selectFeatures);
  const selectedId = useDistrictStore(selectSelectedId);
  const selectDistrict = useDistrictStore((state) => state.selectDistrict);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  useEffect(() => {
    colorStopsRef.current = colorStops;
  }, [colorStops]);

  useEffect(() => {
    pendingSelectedIdRef.current = selectedId ?? null;
  }, [selectedId]);

  useEffect(() => {
    featuresRef.current = features;
  }, [features]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    let cancelled = false;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: NO_BASEMAP_STYLE,
      bounds: SL_BOUNDS,
      fitBoundsOptions: { padding: 40 },
      minZoom: 6,
      maxZoom: 12.5,
      dragRotate: false,
      scrollZoom: true,
      doubleClickZoom: true,
      touchZoomRotate: true,
      attributionControl: false,
    });

    mapRef.current = map;

    map.setMaxBounds(SL_BOUNDS);

    map.on('load', () => {
      if (cancelled) {
        return;
      }

      map.fitBounds(SL_BOUNDS, { padding: 40, animate: false });

      if (map.getLayer(OUTLINE_LAYER_ID)) {
        map.removeLayer(OUTLINE_LAYER_ID);
      }
      if (map.getLayer(FILL_LAYER_ID)) {
        map.removeLayer(FILL_LAYER_ID);
      }
      if (map.getSource(SOURCE_ID)) {
        map.removeSource(SOURCE_ID);
      }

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
            'fill-color': ['interpolate', ['linear'], ['get', 'energy_twh'], ...colorStopsRef.current.flat()],
            'fill-opacity': [
              'case',
              ['boolean', ['feature-state', 'hover'], false],
              1,
              ['boolean', ['feature-state', 'selected'], false],
              0.96,
              0.9,
            ],
            'fill-outline-color': [
              'case',
              ['boolean', ['feature-state', 'selected'], false],
              '#1d4ed8',
              '#0f172a',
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
            'line-color': '#0f172a',
            'line-opacity': 0.85,
          },
        });
      }

      const applyInitialData = () => {
        const source = map.getSource(SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
        if (source) {
          source.setData(toFeatureCollection(featuresRef.current));
        }
        if (map.getLayer(FILL_LAYER_ID)) {
          map.setPaintProperty(FILL_LAYER_ID, 'fill-color', [
            'interpolate',
            ['linear'],
            ['get', 'energy_twh'],
            ...colorStopsRef.current.flat(),
          ]);
        }
        if (pendingSelectedIdRef.current) {
          map.setFeatureState({ source: SOURCE_ID, id: pendingSelectedIdRef.current }, { selected: true });
          selectedIdRef.current = pendingSelectedIdRef.current;
        }
      };

      applyInitialData();
      if (!cancelled) {
        setIsMapReady(true);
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
      cancelled = true;
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [selectDistrict]);

  useEffect(() => {
    if (!isMapReady || !mapRef.current || !features.length) {
      return;
    }
    const map = mapRef.current;
    const applyData = () => {
      const source = map.getSource(SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
      if (source) {
        source.setData(toFeatureCollection(features));
      }
      if (map.getLayer(FILL_LAYER_ID)) {
        map.setPaintProperty(FILL_LAYER_ID, 'fill-color', ['interpolate', ['linear'], ['get', 'energy_twh'], ...colorStops.flat()]);
      }
    };

    applyData();
  }, [colorStops, features, isMapReady]);

  useEffect(() => {
    if (!isMapReady || !mapRef.current) {
      return;
    }
    const map = mapRef.current;
    const pendingSelectedId = pendingSelectedIdRef.current;
    if (selectedIdRef.current === pendingSelectedId) {
      return;
    }
    const applySelection = () => {
      if (!map.getSource(SOURCE_ID)) {
        return;
      }
      if (selectedIdRef.current) {
        map.setFeatureState({ source: SOURCE_ID, id: selectedIdRef.current }, { selected: false });
      }
      if (pendingSelectedId) {
        map.setFeatureState({ source: SOURCE_ID, id: pendingSelectedId }, { selected: true });
      }
      selectedIdRef.current = pendingSelectedId ?? null;
    };

    applySelection();
  }, [isMapReady, selectedId]);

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
        className="pointer-events-none absolute z-10 w-56 rounded-xl border border-slate-200 bg-white/90 p-3 text-xs shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/90"
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{feature.properties.shapeName}</p>
        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-50">{formatTWh(value)}</p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Share: {formatPercent(share)}</p>
      </div>
    );
  }, [features.length, hoverInfo, totalEnergy]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="absolute inset-0" />
      {tooltip}
      {!features.length ? (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm text-slate-500 backdrop-blur dark:bg-slate-900/60 dark:text-slate-400">
          Loading map…
        </div>
      ) : null}
    </div>
  );
}

