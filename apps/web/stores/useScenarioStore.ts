import { create } from 'zustand';

type ScenarioState = {
  activeScenario: string | null;
  setActiveScenario: (id: string | null) => void;
};

export const useScenarioStore = create<ScenarioState>((set) => ({
  activeScenario: null,
  setActiveScenario: (id) => set({ activeScenario: id }),
}));
