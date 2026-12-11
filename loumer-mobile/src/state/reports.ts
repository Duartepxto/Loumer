import { useSyncExternalStore } from "react";
import { kvGet, kvSet } from "./kv";

/*
 * Os teus relatos do estado das pistas (piso, problemas e onde), guardados no telemóvel.
 * Ainda não há contas: por agora só tu os vês, na página da pista.
 */
export type Ground = "Seco" | "Húmido" | "Lama";
export type MyReport = { id: string; trackId: string; ground: Ground; tags: string[]; where: string; at: number };

let all: MyReport[] = kvGet<MyReport[]>("reports", []);
const subs = new Set<() => void>();
const changed = () => {
  kvSet("reports", all);
  subs.forEach((f) => f());
};

export function addReport(r: Omit<MyReport, "id" | "at">) {
  all = [{ ...r, id: Date.now().toString(36), at: Date.now() }, ...all].slice(0, 200);
  changed();
}

export function removeReport(id: string) {
  all = all.filter((r) => r.id !== id);
  changed();
}

/** Os relatos de uma pista, do mais recente para o mais antigo. */
export const reportsFor = (list: MyReport[], trackId: string) => list.filter((r) => r.trackId === trackId);

/** Relato de há menos de 2 dias: conta como o estado atual da pista. */
export const FRESH_MS = 48 * 3600 * 1000;

export function useReports(): MyReport[] {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => all,
  );
}

/** "agora", "há 3 h", "há 2 dias". */
export function agoLabel(ts: number, now = Date.now()) {
  const m = Math.round((now - ts) / 60000);
  if (m < 2) return "agora";
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ontem" : `há ${d} dias`;
}
