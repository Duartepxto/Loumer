import { useEffect, useState } from "react";
import { Platform } from "react-native";
import * as Location from "expo-location";
import type { Sky } from "../ui/WeatherIcon";

/*
 * Previsão real do tempo, do Open-Meteo (gratuito, sem chave, dados de vários serviços meteorológicos).
 * Usa a tua posição se já deste permissão de localização; senão, Braga.
 * Enquanto carrega ou se falhar (sem rede), os ecrãs mostram os dados de demonstração, marcados como Demo.
 */

export type Hour = { label: string; sky: Sky; temp: number; rain: number; day: boolean; tomorrow: boolean };
export type Day = { label: string; sky: Sky; rain: number; min: number; max: number };
export type Forecast = {
  place: string;
  temp: number;
  feels: number;
  sky: Sky;
  min: number;
  max: number;
  windKmh: number;
  windFrom: string;
  humidity: number;
  dewPoint: number;
  rain72h: number;
  nextRainDay: string | null;
  /** Nome do céu de agora (à noite diz "Limpo" em vez de "Sol"). */
  skyLabel: string;
  sunrise: string;
  sunset: string;
  hours: Hour[];
  days: Day[];
  summary: string;
  fetchedAt: number;
};

const BRAGA = { lat: 41.5454, lon: -8.4265, name: "Braga" };
const WEEK = ["Dom.", "Seg.", "Ter.", "Qua.", "Qui.", "Sex.", "Sáb."];
const WEEK_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const WIND = ["norte", "nordeste", "leste", "sudeste", "sul", "sudoeste", "oeste", "noroeste"];

/** Código do tempo (WMO) → os quatro céus que a app desenha. */
export function skyFor(code: number): Sky {
  if (code <= 1) return "sun";
  if (code === 2) return "part";
  if (code === 3 || code === 45 || code === 48) return "cloud";
  return "rain";
}

export const skyName: Record<Sky, string> = { sun: "Sol", part: "Sol e nuvens", cloud: "Nublado", rain: "Chuva" };

/** Nome do céu com a hora em conta: à noite não há "Sol". */
export function skyLabel(sky: Sky, day: boolean) {
  if (day) return skyName[sky];
  return sky === "sun" ? "Limpo" : sky === "part" ? "Pouco nublado" : skyName[sky];
}

const hhmm = (iso: string) => iso.slice(11, 16);

type Raw = {
  current: { time: string; temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; dew_point_2m: number; weather_code: number; wind_speed_10m: number; wind_direction_10m: number };
  hourly: { time: string[]; temperature_2m: number[]; weather_code: number[]; precipitation_probability: number[]; is_day: number[] };
  daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: number[]; precipitation_sum: number[]; sunrise: string[]; sunset: string[] };
};

function shape(raw: Raw, place: string): Forecast {
  const c = raw.current;
  const today = c.time.slice(0, 10);
  const di = raw.daily.time.indexOf(today);
  // Horas: a partir da hora atual, 12 horas.
  const hNow = raw.hourly.time.findIndex((t) => t.slice(0, 13) === c.time.slice(0, 13));
  const hours: Hour[] = raw.hourly.time.slice(Math.max(0, hNow), Math.max(0, hNow) + 12).map((t, k) => {
    const i = Math.max(0, hNow) + k;
    return { label: k === 0 ? "Agora" : `${Number(t.slice(11, 13))}h`, sky: skyFor(raw.hourly.weather_code[i]), temp: Math.round(raw.hourly.temperature_2m[i]), rain: raw.hourly.precipitation_probability[i] ?? 0, day: raw.hourly.is_day[i] === 1, tomorrow: t.slice(0, 10) !== today };
  });
  const days: Day[] = raw.daily.time.slice(di, di + 7).map((t, k) => {
    const i = di + k;
    const d = new Date(`${t}T12:00:00`);
    return { label: k === 0 ? "Hoje" : WEEK[d.getDay()], sky: skyFor(raw.daily.weather_code[i]), rain: raw.daily.precipitation_probability_max[i] ?? 0, min: Math.round(raw.daily.temperature_2m_min[i]), max: Math.round(raw.daily.temperature_2m_max[i]) };
  });
  const rain72h = raw.daily.precipitation_sum.slice(Math.max(0, di - 3), di).reduce((a, b) => a + (b ?? 0), 0);
  const next = raw.daily.time.slice(di + 1, di + 7).findIndex((_, k) => (raw.daily.precipitation_probability_max[di + 1 + k] ?? 0) >= 50);
  const nextRainDay = next >= 0 ? WEEK_LONG[new Date(`${raw.daily.time[di + 1 + next]}T12:00:00`).getDay()] : null;
  const sky = skyFor(c.weather_code);
  const label = skyLabel(sky, hours[0]?.day ?? true);
  const win = bestWindow(hours);
  const maxRain = Math.max(0, ...hours.map((h) => h.rain));
  const summary = win
    ? `${label} agora. Melhor janela com luz: ${win}.`
    : maxRain < 20
      ? `${label} agora. Sem chuva nas próximas 12 horas.`
      : `${label} agora. Chuva provável nas próximas horas.`;
  return {
    place,
    skyLabel: label,
    temp: Math.round(c.temperature_2m),
    feels: Math.round(c.apparent_temperature),
    sky,
    min: days[0]?.min ?? Math.round(c.temperature_2m),
    max: days[0]?.max ?? Math.round(c.temperature_2m),
    windKmh: Math.round(c.wind_speed_10m),
    windFrom: WIND[Math.round(((c.wind_direction_10m % 360) / 45)) % 8],
    humidity: Math.round(c.relative_humidity_2m),
    dewPoint: Math.round(c.dew_point_2m),
    rain72h: Math.round(rain72h * 10) / 10,
    nextRainDay,
    sunrise: hhmm(raw.daily.sunrise[di]),
    sunset: hhmm(raw.daily.sunset[di]),
    hours,
    days,
    summary,
    fetchedAt: Date.now(),
  };
}

/** Maior bloco seguido de horas de luz com chuva abaixo de 20 %, nas próximas 12 horas. Null à noite. */
export function bestWindow(hours: Hour[]): string | null {
  let best: [number, number] | null = null;
  let start = -1;
  hours.forEach((h, i) => {
    if (h.rain < 20 && h.day) {
      if (start < 0) start = i;
      if (!best || i - start > best[1] - best[0]) best = [start, i];
    } else start = -1;
  });
  if (!best) return null;
  const [a, b] = best as [number, number];
  if (b - a < 1) return null;
  const when = hours[a].tomorrow ? "amanhã" : "hoje";
  return `${when}, ${hours[a].label === "Agora" ? "agora" : hours[a].label}–${hours[b].label}`;
}

/** Nome da cidade onde estás (o telemóvel traduz a posição). Sem resposta, diz "Perto de ti". */
async function cityName(lat: number, lon: number) {
  try {
    const [a] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
    return a?.city || a?.subregion || a?.district || a?.region || "Perto de ti";
  } catch {
    return "Perto de ti";
  }
}

/** Posição para a previsão: a tua, se já autorizaste a localização; senão Braga. Nunca pede permissão aqui. */
async function where() {
  if (Platform.OS === "web") return BRAGA;
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) return BRAGA;
    const pos = await Location.getLastKnownPositionAsync();
    if (!pos) return BRAGA;
    const { latitude: lat, longitude: lon } = pos.coords;
    return { lat, lon, name: await cityName(lat, lon) };
  } catch {
    return BRAGA;
  }
}

export async function fetchForecast(): Promise<Forecast> {
  const p = await where();
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${p.lat.toFixed(3)}&longitude=${p.lon.toFixed(3)}` +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,weather_code,wind_speed_10m,wind_direction_10m" +
    "&hourly=temperature_2m,weather_code,precipitation_probability,is_day" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset" +
    "&timezone=auto&past_days=3&forecast_days=7";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo respondeu ${res.status}`);
  return shape((await res.json()) as Raw, p.name);
}

// Guarda a última previsão durante 15 minutos, para não pedir de novo a cada ecrã.
let cache: Forecast | null = null;
let pending: Promise<Forecast> | null = null;
const FRESH_MS = 15 * 60 * 1000;

/** Previsão real, ou null enquanto carrega / se falhar (aí usa-se a demonstração). */
export function useForecast(): Forecast | null {
  const [f, setF] = useState<Forecast | null>(cache);
  useEffect(() => {
    if (cache && Date.now() - cache.fetchedAt < FRESH_MS) return;
    let alive = true;
    pending ??= fetchForecast().finally(() => (pending = null));
    pending
      .then((x) => {
        cache = x;
        if (alive) setF(x);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return f;
}
