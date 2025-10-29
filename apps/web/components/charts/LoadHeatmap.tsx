'use client';

import { useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath, scaleLinear } from 'd3';
import type { DistrictEnergyFeature } from '@/lib/types';
import { formatTWh } from '@/lib/formats';

type LoadHeatmapProps = {
  features: DistrictEnergyFeature[];
};

export function LoadHeatmap({ features }: LoadHeatmapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number; feature: DistrictEnergyFeature } | null>(null);

  const collection = useMemo(() => ({ type: 'FeatureCollection' as const, features }), [features]);

  const projection = useMemo(() => {
    const proj = geoMercator();
    if (features.length > 0) {
      proj.fitSize([720, 480], collection as any);
    } else {
      proj.center([80.7718, 7.8731]).scale(5000);
    }
    return proj;
  }, [collection, features]);

  const path = useMemo(() => geoPath(projection), [projection]);

  const colorScale = createColorScale(features);

  return (
    <div className="relative">
      <svg
        ref={svgRef}
        viewBox="0 0 720 480"
        className="h-[360px] w-full rounded-lg border border-slate-200 bg-white"
        role="img"
        aria-label="Sri Lanka district energy map"
        onMouseLeave={() => setHover(null)}
      >
        <g>
          {features.map((feature) => {
            const d = path(feature as any);
            if (!d) return null;
            return (
              <path
                key={feature.properties.shapeISO}
                d={d}
                fill={colorScale(feature.properties.energy_twh)}
                stroke="#0f172a"
                strokeWidth={0.5}
                opacity={0.85}
                onMouseMove={(event) => {
                  if (!svgRef.current) return;
                  const bounds = svgRef.current.getBoundingClientRect();
                  setHover({
                    feature,
                    x: event.clientX - bounds.left + 12,
                    y: event.clientY - bounds.top + 12,
                  });
                }}
                onFocus={(event) => {
                  if (!svgRef.current) return;
                  const bounds = svgRef.current.getBoundingClientRect();
                  setHover({
                    feature,
                    x: bounds.width / 2,
                    y: bounds.height / 2,
                  });
                }}
                tabIndex={0}
              />
            );
          })}
        </g>
      </svg>
      {hover ? (
        <div
          className="pointer-events-none absolute z-10 min-w-[220px] rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-lg"
          style={{ left: hover.x, top: hover.y }}
        >
          <div className="font-semibold text-slate-900">District: {hover.feature.properties.shapeName}</div>
          <div className="mt-1">Estimated Energy Use: {formatTWh(hover.feature.properties.energy_twh)}</div>
        </div>
      ) : null}
    </div>
  );
}

export default LoadHeatmap;

function createColorScale(features: DistrictEnergyFeature[]) {
  if (features.length === 0) {
    return () => '#bae6fd';
  }
  const values = features.map((feature) => feature.properties.energy_twh);
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) {
    return () => 'rgba(14, 116, 144, 0.7)';
  }
  return scaleLinear<string>().domain([min, max]).range(['#bae6fd', '#0c4a6e']);
}
