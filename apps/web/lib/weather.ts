export type WeatherPoint = {
  dt: number;
  temp: number;
  [key: string]: unknown;
};

export type WeatherResponse = {
  lat: number;
  lon: number;
  timezone: string;
  hourly?: WeatherPoint[];
  daily?: Array<{ dt: number; temp: { min: number; max: number } }>;
};

export const seedDistrictCoords: Record<number, { lat: number; lon: number; name: string }> = {
  0: { lat: 6.9271, lon: 79.8612, name: 'Colombo' },
  1: { lat: 7.2906, lon: 80.6337, name: 'Kandy' },
  2: { lat: 6.0535, lon: 80.221, name: 'Galle' },
  3: { lat: 9.6615, lon: 80.0255, name: 'Jaffna' },
};

const DEFAULT_EXCLUDE = 'minutely';

function getApiKey() {
  const key = process.env.OWM_API_KEY;
  if (!key) {
    throw new Error('Missing OWM_API_KEY');
  }
  return key;
}

export async function fetchWeather(lat: number, lon: number): Promise<WeatherResponse> {
  const key = getApiKey();
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    units: 'metric',
    exclude: DEFAULT_EXCLUDE,
    appid: key,
  });
  const response = await fetch(`https://api.openweathermap.org/data/3.0/onecall?${params.toString()}`, {
    next: { revalidate: 600 },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`OpenWeatherMap error ${response.status}: ${message}`);
  }

  const data = (await response.json()) as WeatherResponse;
  if (data && Array.isArray(data.hourly)) {
    data.hourly = data.hourly.filter((point) => typeof point.dt === 'number' && typeof point.temp === 'number');
  }
  if (data && Array.isArray(data.daily)) {
    data.daily = data.daily.filter((day) => typeof day.dt === 'number' && typeof day.temp?.min === 'number');
  }
  return data;
}
