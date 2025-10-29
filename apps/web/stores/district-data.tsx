'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { DistrictEnergyFeature, DistrictFeatureCollection } from '@/lib/types';
import type { FeatureCollection } from 'geojson';

type DistrictDataState = {
  features: DistrictEnergyFeature[];
  isLoading: boolean;
  error?: string;
  refresh: () => void;
};

const DistrictDataContext = createContext<DistrictDataState | undefined>(undefined);

function hashString(input: string): number {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }
  return hash;
}

function seededRandom(seed: string): number {
  const base = hashString(seed);
  const x = Math.sin(base) * 10000;
  return x - Math.floor(x);
}

function assignEnergy(collection: DistrictFeatureCollection): DistrictEnergyFeature[] {
  return collection.features.map((feature, index) => {
    const name = feature.properties?.shapeName ?? `District ${index + 1}`;
    const iso = feature.properties?.shapeISO ?? `${index}`;
    const random = seededRandom(iso + name);
    const energy = Number((2.5 + random * 4.5).toFixed(2));
    return {
      ...feature,
      properties: {
        ...feature.properties,
        shapeName: name,
        shapeISO: iso,
        energy_twh: energy,
      },
    } as DistrictEnergyFeature;
  });
}

export function DistrictDataProvider({ children }: { children: React.ReactNode }) {
  const [features, setFeatures] = useState<DistrictEnergyFeature[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const response = await fetch('/api/districts');
      if (!response.ok) {
        throw new Error(`Request failed ${response.status}`);
      }
      const json = (await response.json()) as FeatureCollection;
      const collection = json as DistrictFeatureCollection;
      const enriched = assignEnergy(collection);
      setFeatures(enriched);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      setFeatures([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const value = useMemo(() => ({ features, isLoading, error, refresh: load }), [features, isLoading, error, load]);

  return <DistrictDataContext.Provider value={value}>{children}</DistrictDataContext.Provider>;
}

export function useDistrictData(): DistrictDataState {
  const context = useContext(DistrictDataContext);
  if (!context) {
    throw new Error('useDistrictData must be used within a DistrictDataProvider');
  }
  return context;
}
