import type { Pt } from "../data/geo";
import type { Run } from "./detect";

/** Uma gravação tua (não é demonstração, exceto no browser, onde fica marcada como demo). */
export type MyRide = {
  id: number;
  started: number;
  mode: "descida" | "passeio";
  seconds: number;
  movingSeconds: number;
  distanceM: number;
  dropM: number;
  maxSpeed: number;
  points: number;
  /** true só no browser: gravação simulada. */
  demo: boolean;
  /** Descidas de pistas conhecidas encontradas nesta gravação. */
  runs: Run[];
};

/** O teu melhor numa pista (tempo total e cada setor), sem contar uma gravação. */
export function bestOf(all: MyRide[], trackId: string, exceptRide?: number) {
  let best: number | null = null;
  let sectors: number[] | null = null;
  for (const r of all) {
    if (r.id === exceptRide) continue;
    for (const run of r.runs) {
      if (run.trackId !== trackId || run.manual) continue;
      if (best === null || run.time < best) best = run.time;
      sectors = sectors ? sectors.map((v, i) => Math.min(v, run.sectors[i] ?? v)) : [...run.sectors];
    }
  }
  return { best, sectors };
}

const WEEK = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MONTH = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];

/** "Hoje, 17:42", "Ontem, 9:05", "Sábado, 11:20" (última semana) ou "3 dez., 09:40". */
export function whenLabel(ts: number, now = Date.now()) {
  const d = new Date(ts);
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(new Date(now)) - day(d)) / 86400000);
  if (diff === 0) return `Hoje, ${hm}`;
  if (diff === 1) return `Ontem, ${hm}`;
  if (diff < 7) return `${WEEK[d.getDay()]}, ${hm}`;
  return `${d.getDate()} ${MONTH[d.getMonth()]}, ${hm}`;
}

/** Início da semana (segunda-feira, 00:00). */
export function weekStart(now = Date.now()) {
  const d = new Date(now);
  const back = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime();
}

export type RideTrail = Pt[];
