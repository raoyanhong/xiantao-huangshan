/** 气象服务接口 → 「养」面板气象数据契约。全部数值来自实时预报接口，无内置快照。 */
import { env } from '@/config/env';
import type { WeatherData } from '@/modules/farm-chain/types';

interface OpenMeteoResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    precipitation?: number;
    weather_code?: number;
    surface_pressure?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    wind_speed_10m_max?: number[];
  };
}

const TIMEOUT = 6_500;

/** 接口缺项用 0，不臆造业务数值 */
function num(value: number | undefined | null): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/** 无实时数据时的空壳：只保留观测点配置，不携带任何写死气象值 */
export function emptyWeather(): WeatherData {
  return {
    location: env.weather.location,
    latitude: env.weather.latitude,
    longitude: env.weather.longitude,
    source: 'Open-Meteo 实时预报接口',
    live: false,
    current: null,
    daily: [],
  };
}

/** 拉取观测点实况与 7 日预报；失败直接抛出，由调用方决定提示方式 */
export async function getWeather(): Promise<WeatherData> {
  const url = new URL(env.weather.baseUrl);
  url.searchParams.set('latitude', String(env.weather.latitude));
  url.searchParams.set('longitude', String(env.weather.longitude));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m',
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max',
  );
  url.searchParams.set('timezone', 'Asia/Shanghai');
  url.searchParams.set('forecast_days', '7');

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url.toString(), {
      cache: 'no-store',
      mode: 'cors',
      credentials: 'omit',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`气象接口 HTTP ${response.status}`);
    const payload = (await response.json()) as OpenMeteoResponse;
    const current = payload.current;
    const daily = payload.daily;
    if (!current?.time || !daily?.time?.length) throw new Error('气象接口数据不完整');

    return {
      ...emptyWeather(),
      live: true,
      current: {
        time: current.time,
        temperature: num(current.temperature_2m),
        apparentTemperature: num(current.apparent_temperature),
        humidity: num(current.relative_humidity_2m),
        precipitation: num(current.precipitation),
        weatherCode: num(current.weather_code),
        pressure: num(current.surface_pressure),
        windSpeed: num(current.wind_speed_10m),
        windDirection: num(current.wind_direction_10m),
      },
      daily: daily.time.map((date, index) => ({
        date,
        weatherCode: num(daily.weather_code?.[index]),
        tempMax: num(daily.temperature_2m_max?.[index]),
        tempMin: num(daily.temperature_2m_min?.[index]),
        precipitationProbability: num(daily.precipitation_probability_max?.[index]),
        windMax: num(daily.wind_speed_10m_max?.[index]),
      })),
    };
  } finally {
    window.clearTimeout(timer);
  }
}
