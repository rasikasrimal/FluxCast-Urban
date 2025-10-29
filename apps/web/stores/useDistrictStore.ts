'use client';

import { create } from 'zustand';
import type { DistrictEnergyFeature } from '@/lib/types';

type DistrictStore = {
  features: DistrictEnergyFeature[];
  selectedId: string | null;
  setFeatures: (features: DistrictEnergyFeature[]) => void;
  selectDistrict: (id: string | null) => void;
};

export const useDistrictStore = create<DistrictStore>((set, get) => ({
  features: [],
  selectedId: null,
  setFeatures: (features) => {
    const previousId = get().selectedId;
    const validSelection = previousId && features.some((feature) => feature.properties.shapeISO === previousId);
    const fallback = features[0]?.properties.shapeISO ?? null;
    set({
      features,
      selectedId: validSelection ? previousId : fallback,
    });
  },
  selectDistrict: (id) => {
    set({ selectedId: id });
  },
}));

export const selectFeatures = (state: DistrictStore) => state.features;
export const selectSelectedId = (state: DistrictStore) => state.selectedId;
export const selectSelectedFeature = (state: DistrictStore) =>
  state.selectedId ? state.features.find((feature) => feature.properties.shapeISO === state.selectedId) : undefined;

