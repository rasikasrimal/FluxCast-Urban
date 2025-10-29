import type { DistrictEnergyFeature } from '@/lib/types';

const GEOBOUNDARIES_URL =
  'https://github.com/wmgeolab/geoBoundaries/raw/9469f09/releaseData/gbOpen/LKA/ADM2/geoBoundaries-LKA-ADM2.geojson';
const GEOBOUNDARIES_MEDIA_URL =
  'https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/9469f09/releaseData/gbOpen/LKA/ADM2/geoBoundaries-LKA-ADM2.geojson';

const TARGET_TOTAL_TWH = 132;

let cachedFeatures: DistrictEnergyFeature[] | null = null;

type RawFeature = {
  id?: string | number;
  properties?: Record<string, unknown>;
  geometry: unknown;
  type: string;
};

type RawCollection = {
  type: 'FeatureCollection';
  features: RawFeature[];
};

async function fetchCollection(): Promise<RawCollection> {
  const response = await fetch(GEOBOUNDARIES_URL, {
    next: { revalidate: 3600 },
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch GeoBoundaries dataset (${response.status})`);
  }

  const text = await response.text();
  if (!text.startsWith('version https://git-lfs.github.com/spec/v1')) {
    return JSON.parse(text) as RawCollection;
  }

  const mediaResponse = await fetch(GEOBOUNDARIES_MEDIA_URL, { next: { revalidate: 3600 } });
  if (!mediaResponse.ok) {
    throw new Error(`Failed to fetch GeoBoundaries media dataset (${mediaResponse.status})`);
  }
  return (await mediaResponse.json()) as RawCollection;
}

function deterministicRandom(seed: string): number {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(index);
    hash |= 0;
  }
  const x = Math.sin(hash) * 10000;
  return x - Math.floor(x);
}

function withEnergyValues(collection: RawCollection): DistrictEnergyFeature[] {
  const baseValues = collection.features.map((feature, index) => {
    const properties = feature.properties ?? {};
    const iso = String(properties.shapeISO ?? properties.shapeID ?? `LKA-${index + 1}`);
    const name = String(properties.shapeName ?? `District ${index + 1}`);
    const random = deterministicRandom(`${iso}-${name}`);
    const baseline = 2.8 + random * 4.2;
    return { iso, name, baseline };
  });

  const totalBaseline = baseValues.reduce((sum, item) => sum + item.baseline, 0);
  const scalingFactor = totalBaseline > 0 ? TARGET_TOTAL_TWH / totalBaseline : 1;

  return collection.features.map((feature, index) => {
    const { iso, name, baseline } = baseValues[index];
    const energy = Number((baseline * scalingFactor).toFixed(2));
    const enriched: DistrictEnergyFeature = {
      ...(feature as DistrictEnergyFeature),
      id: iso,
      properties: {
        ...(feature.properties as Record<string, unknown>),
        shapeISO: iso,
        shapeName: name,
        energy_twh: energy,
      },
    };
    return enriched;
  });
}

export async function fetchGeoBoundaries(): Promise<DistrictEnergyFeature[]> {
  if (cachedFeatures) {
    return cachedFeatures.map((feature) => ({
      ...feature,
      properties: { ...feature.properties },
    }));
  }

  const collection = await fetchCollection();
  const enriched = withEnergyValues(collection);
  cachedFeatures = enriched;

  return enriched.map((feature) => ({
    ...feature,
    properties: { ...feature.properties },
  }));
}

