import { create } from 'zustand';
import { ForecastResponse } from '@/lib/types';

type ForecastState = {
  districtId: number;
  horizon: number;
  forecast: ForecastResponse | null;
  isLoading: boolean;
  setDistrictId: (id: number) => void;
  setHorizon: (hours: number) => void;
  setForecast: (data: ForecastResponse | null) => void;
  setLoading: (value: boolean) => void;
};

export const useForecastStore = create<ForecastState>((set) => ({
  districtId: 12,
  horizon: 72,
  forecast: null,
  isLoading: false,
  setDistrictId: (districtId) => set({ districtId }),
  setHorizon: (horizon) => set({ horizon }),
  setForecast: (forecast) => set({ forecast }),
  setLoading: (isLoading) => set({ isLoading }),
}));
