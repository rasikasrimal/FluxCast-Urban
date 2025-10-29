import { create } from 'zustand';
import { ForecastResponse, ScenarioRequest, ScenarioResponse } from '@/lib/types';

export type ScenarioParams = ScenarioRequest['interventions'];

type ScenarioState = {
  baseline: ForecastResponse | null;
  scenario: ScenarioResponse | null;
  params: ScenarioParams;
  isSubmitting: boolean;
  setParams: (patch: Partial<ScenarioParams>) => void;
  setSubmitting: (value: boolean) => void;
  setBaseline: (baseline: ForecastResponse | null) => void;
  setScenarioResult: (scenario: ScenarioResponse | null) => void;
};

const defaultParams: ScenarioParams = {
  demand_shift: { sector: 'commercial', pct: 0 },
  temp_delta_c: 0,
  holiday: false,
};

export const useScenarioStore = create<ScenarioState>((set) => ({
  baseline: null,
  scenario: null,
  params: defaultParams,
  isSubmitting: false,
  setParams: (patch) =>
    set((state) => ({
      params: {
        ...state.params,
        ...patch,
        demand_shift: {
          sector: patch.demand_shift?.sector ?? state.params.demand_shift?.sector ?? 'commercial',
          pct: patch.demand_shift?.pct ?? state.params.demand_shift?.pct ?? 0,
        },
      },
    })),
  setSubmitting: (isSubmitting) => set({ isSubmitting }),
  setBaseline: (baseline) => set({ baseline }),
  setScenarioResult: (scenario) => set({ scenario }),
}));
