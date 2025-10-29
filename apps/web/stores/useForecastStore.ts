import { create } from 'zustand';

type ForecastState = {
  lastUpdated: string | null;
  setLastUpdated: (timestamp: string) => void;
};

export const useForecastStore = create<ForecastState>((set) => ({
  lastUpdated: null,
  setLastUpdated: (timestamp) => set({ lastUpdated: timestamp }),
}));
