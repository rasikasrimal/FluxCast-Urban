import type { Feature, FeatureCollection, Geometry } from 'geojson';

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
