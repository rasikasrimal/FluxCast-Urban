'use client';

import 'mapbox-gl/dist/mapbox-gl.css';

import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';
import type { Map } from 'mapbox-gl';
import { MAPBOX_STYLE, isMapboxAvailable, loadMapboxGL } from '@/lib/mapbox';

type DistrictMapProps = {
  className?: string;
  onReady?: (map: Map) => void;
  fallback?: React.ReactNode;
};

export function DistrictMap({ className, onReady, fallback }: DistrictMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mapInstance: Map | null = null;
    let cancelled = false;

    if (!isMapboxAvailable()) {
      setIsLoading(false);
      return () => undefined;
    }

    loadMapboxGL().then((mapbox) => {
      if (cancelled || !containerRef.current) return;
      mapInstance = new mapbox.Map({
        container: containerRef.current,
        style: MAPBOX_STYLE,
        center: [-73.9857, 40.7484],
        zoom: 10.5,
        attributionControl: true,
      });

      mapInstance.on('load', () => {
        setIsLoading(false);
        onReady?.(mapInstance!);
      });
    });

    return () => {
      cancelled = true;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, [onReady]);

  if (!isMapboxAvailable()) {
    return (
      <div className={clsx('flex h-full min-h-[320px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white', className)}>
        {fallback ?? <span className="text-sm text-slate-500">Add NEXT_PUBLIC_MAPBOX_TOKEN to enable the districts map.</span>}
      </div>
    );
  }

  return (
    <div className={clsx('relative h-full min-h-[320px] overflow-hidden rounded-lg border border-slate-200 bg-white', className)}>
      <div ref={containerRef} className="absolute inset-0" aria-label="District map" role="img" />
      {isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm text-slate-500">Loading map…</div>
      ) : null}
    </div>
  );
}

export default DistrictMap;
