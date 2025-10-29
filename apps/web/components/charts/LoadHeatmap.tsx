'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { GeoJSONSource, Map } from 'mapbox-gl';
import DistrictMap from '@/components/maps/DistrictMap';
import { formatMegawatts, formatPercent } from '@/lib/formats';
import type { DistrictGeoJSONFeature } from '@/lib/types';

type LoadHeatmapProps = {
  features: DistrictGeoJSONFeature[];
};

function computeColor(value: number, domain: [number, number]) {
  const [min, max] = domain;
  if (max === min) return 'rgba(59, 130, 246, 0.45)';
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const start = [56, 189, 248];
  const end = [14, 116, 144];
  const rgb = start.map((channel, index) => Math.round(channel + (end[index] - channel) * ratio)) as [number, number, number];
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.6)`;
}

export function LoadHeatmap({ features }: LoadHeatmapProps) {
  const mapRef = useRef<Map | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number; feature: DistrictGeoJSONFeature | null }>({
    x: 0,
    y: 0,
    feature: null,
  });

  const { colored, domain } = useMemo(() => {
    if (features.length === 0) {
      return {
        colored: { type: 'FeatureCollection' as const, features: [] },
        domain: [0, 1] as [number, number],
      };
    }
    const values = features.map((feature) => feature.properties.load_mw);
    const bounds: [number, number] = [Math.min(...values), Math.max(...values)];
    const enriched = {
      type: 'FeatureCollection' as const,
      features: features.map((feature) => ({
        ...feature,
        properties: {
          ...feature.properties,
          fillColor: computeColor(feature.properties.load_mw, bounds),
        },
      })),
    };
    return { colored: enriched, domain: bounds };
  }, [features]);

  const handleReady = (map: Map) => {
    mapRef.current = map;
    if (map.getSource('districts')) {
      map.removeLayer('district-borders');
      map.removeLayer('district-fills');
      map.removeSource('districts');
    }

    map.addSource('districts', {
      type: 'geojson',
      data: colored,
    });

    map.addLayer({
      id: 'district-fills',
      type: 'fill',
      source: 'districts',
      paint: {
        'fill-color': ['case', ['has', 'fillColor'], ['to-color', ['get', 'fillColor']], 'rgba(56, 189, 248, 0.4)'],
        'fill-opacity': 0.8,
      },
    });

    map.addLayer({
      id: 'district-borders',
      type: 'line',
      source: 'districts',
      paint: {
        'line-width': 0.75,
        'line-color': '#0f172a',
        'line-opacity': 0.35,
      },
    });

    map.on('mousemove', 'district-fills', (event) => {
      map.getCanvas().style.cursor = 'pointer';
      const feature = event.features?.[0] as DistrictGeoJSONFeature | undefined;
      if (feature) {
        setHover({ x: event.point.x, y: event.point.y, feature });
      }
    });

    map.on('mouseleave', 'district-fills', () => {
      map.getCanvas().style.cursor = '';
      setHover((state) => ({ ...state, feature: null }));
    });
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const source = map.getSource('districts') as GeoJSONSource | undefined;
    if (source) {
      source.setData(colored as any);
    }
  }, [colored]);

  return (
    <div className="relative">
      <DistrictMap
        className="h-[360px]"
        onReady={handleReady}
        fallback={<span className="text-sm text-slate-500">Mapbox token required for heatmap.</span>}
      />
      {hover.feature ? (
        <div
          className="pointer-events-none absolute z-10 min-w-[200px] rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-none"
          style={{ left: hover.x + 12, top: hover.y + 12 }}
          role="status"
          aria-live="polite"
        >
          <div className="font-semibold text-slate-900">{hover.feature.properties.name}</div>
          <div className="mt-1 flex flex-col gap-1">
            <span>Current: {formatMegawatts(hover.feature.properties.load_mw)}</span>
            <span>Next hour: {formatMegawatts(hover.feature.properties.next_hour_mw)}</span>
            <span>Error: {formatPercent(hover.feature.properties.error_pct)}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default LoadHeatmap;
