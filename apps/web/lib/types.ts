import type { Feature, FeatureCollection, Geometry } from 'geojson';

// Ember API shared types

export type EmberStats = {
  timestamp: string;
  response_time_in_seconds: number;
  number_of_records: number;
  rate_limit?: string | null;
  query_parameters_used?: Record<string, unknown>;
  available_metrics?: string[];
  query_value_range?: Record<string, unknown>;
  query_all_dates_value_range?: Record<string, unknown>;
  [key: string]: unknown;
};

export type EmberDemandPoint = {
  entity: string;
  entity_code: string;
  date: string;
  demand_twh: number;
  is_aggregate_entity?: boolean;
};

export type EmberDemandPayload = {
  stats: EmberStats;
  data: EmberDemandPoint[];
};

export type EmberGenerationPoint = {
  entity: string;
  entity_code: string;
  date: string;
  series: string;
  generation_twh: number;
  share_of_generation_pct?: number;
  is_aggregate_series?: boolean;
  is_aggregate_entity?: boolean;
};

export type EmberGenerationPayload = {
  stats: EmberStats;
  data: EmberGenerationPoint[];
};

export type EmberCapacityPoint = {
  entity: string;
  entity_code: string;
  date: string;
  series: string;
  capacity_gw: number;
  capacity_w_per_capita?: number;
  is_aggregate_series?: boolean;
  is_aggregate_entity?: boolean;
};

export type EmberCapacityPayload = {
  stats: EmberStats;
  data: EmberCapacityPoint[];
};

export type EmberCIPoint = {
  entity: string;
  entity_code: string;
  date: string;
  emissions_intensity_gco2_per_kwh: number;
};

export type EmberCIPayload = {
  stats: EmberStats;
  data: EmberCIPoint[];
};

export type EmberEmissionsPoint = {
  entity: string;
  entity_code: string;
  date: string;
  series: string;
  emissions_mt_co2: number;
  is_aggregate_series?: boolean;
};

export type EmberEmissionsPayload = {
  stats: EmberStats;
  data: EmberEmissionsPoint[];
};

export type EmberOptionsEntry = {
  label?: string;
  value: string | number;
  [key: string]: unknown;
};

export type EmberOptionsPayload = {
  stats?: EmberStats;
  data: EmberOptionsEntry[];
};

export type ForecastPoint = {
  t: string; // ISO timestamp
  mean: number;
  lo80?: number;
  hi80?: number;
  lo95?: number;
  hi95?: number;
};

// GeoJSON / district types used by the dashboard

export type DistrictProperties = {
  shapeName: string;
  shapeISO: string;
  shapeID?: string;
  shapeGroup?: string;
  shapeType?: string;
};

export type DistrictFeature = Feature<Geometry, DistrictProperties>;

export type DistrictFeatureCollection = FeatureCollection<Geometry, DistrictProperties>;

export type DistrictEnergyProperties = DistrictProperties & {
  energy_twh: number;
};

export type DistrictEnergyFeature = Feature<Geometry, DistrictEnergyProperties>;

export type DistrictEnergyCollection = FeatureCollection<Geometry, DistrictEnergyProperties>;
