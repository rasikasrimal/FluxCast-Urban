export type EmberDemandPoint = {
  date: string;
  demand_twh: number;
  demand_mwh_per_capita?: number;
};

export type EmberDemandPayload = {
  raw: unknown;
  thin: EmberDemandPoint[];
  range?: { min?: number; max?: number };
};

export type EmberGenerationPoint = {
  date: string;
  series: string;
  generation_twh: number;
  share_of_generation_pct?: number;
};

export type EmberGenerationPayload = {
  raw: unknown;
  thin: EmberGenerationPoint[];
};

export type EmberCIPoint = {
  date: string;
  emissions_intensity_gco2_per_kwh: number;
};

export type EmberCIPayload = {
  raw: unknown;
  thin: EmberCIPoint[];
};

export type EmberCapacityPoint = {
  date: string;
  series: string;
  capacity_gw: number;
  capacity_w_per_capita?: number;
};

export type EmberCapacityPayload = {
  raw: unknown;
  thin: EmberCapacityPoint[];
};

export type EmberEmissionsPoint = {
  date: string;
  series: string;
  emissions_mtco2: number;
  share_of_emissions_pct?: number;
};

export type EmberEmissionsPayload = {
  raw: unknown;
  thin: EmberEmissionsPoint[];
};

export type EmberOptionsPayload = {
  raw: unknown;
  options: string[];
};

export type ForecastPoint = {
  t: string;
  mean: number;
  lo80: number;
  hi80: number;
  lo95: number;
  hi95: number;
};

export type DistrictFeatureProperties = {
  id: number;
  name: string;
  load_mw: number;
  next_hour_mw: number;
  error_pct: number;
};

export type DistrictGeoJSONFeature = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon, DistrictFeatureProperties>;
