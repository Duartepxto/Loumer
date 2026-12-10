import type { Pt } from "../data/geo";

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
};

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
