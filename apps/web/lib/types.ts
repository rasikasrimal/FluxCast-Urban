export type ForecastPoint = {
  t: string;
  mean: number;
  lo80: number;
  hi80: number;
  lo95: number;
  hi95: number;
};

export type ForecastResponse = {
  district_id: number;
  issued_at: string;
  horizon: number;
  points: ForecastPoint[];
  model_version: string;
};

export type ScenarioRequest = {
  district_id: number;
  horizon: number;
  interventions: {
    demand_shift?: { sector: 'residential' | 'commercial' | 'industrial'; pct: number };
    temp_delta_c?: number;
    holiday?: boolean;
  };
};

export type ScenarioResponse = ForecastResponse & {
  scenario?: { applied: boolean; params: ScenarioRequest['interventions'] };
  baseline?: ForecastResponse;
};

export type RegistryRow = {
  version: string;
  issued: string;
  mae: number;
  mape: number;
  drift: 'low' | 'med' | 'high';
};

export type EnergySnapshot = {
  asOf: string;
  currentMW: number;
  deltaPct: number;
  peak24hMW: number;
  min24hMW: number;
  forecast: {
    next1hMW: number;
    next3hMW: number;
    next24hMW: number;
  };
};

export type NowcastMessage = {
  district_id: number;
  observed_mw: number;
  issued_at: string;
};

export type DistrictFeatureProperties = {
  id: number;
  name: string;
  load_mw: number;
  next_hour_mw: number;
  error_pct: number;
};

export type DistrictGeoJSONFeature = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon, DistrictFeatureProperties>;
