import { useSyncExternalStore } from "react";
import { kvGet, kvSet } from "./kv";
import type { BikeSetup } from "./setup";

/*
 * O que escreves sobre uma volta depois de a gravar (como no Strava): nome, descrição,
 * a bike que levaste e se fica privada. Guardado no telemóvel, ao lado da gravação.
 */

export type RideDetails = {
  title?: string;
  notes?: string;
  bikeId?: string | null;
  /** Cópia do setup que a bike tinha quando a associaste a esta volta (não muda se mexeres na bike depois). */
  setup?: BikeSetup;
  feel?: 1 | 2 | 3 | 4 | 5;
  private?: boolean;
};

let all: Record<string, RideDetails> = kvGet<Record<string, RideDetails>>("rideDetails", {});
const subs = new Set<() => void>();

// Sempre o mesmo objeto vazio, para o React não achar que mudou a cada leitura.
const EMPTY: RideDetails = Object.freeze({});
export const rideDetails = (id: number | string): RideDetails => all[String(id)] ?? EMPTY;

export function saveRideDetails(id: number | string, d: RideDetails) {
  all = { ...all, [String(id)]: { ...rideDetails(id), ...d } };
  kvSet("rideDetails", all);
  subs.forEach((f) => f());
}

export function forgetRideDetails(id: number | string) {
  const { [String(id)]: _gone, ...rest } = all;
  all = rest;
  kvSet("rideDetails", all);
  subs.forEach((f) => f());
}

/** Detalhes de uma volta; volta a desenhar quando mudam. */
export function useRideDetails(id: number | string): RideDetails {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => rideDetails(id),
  );
}

const DAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Nome automático, como no Strava: a pista, se a detetámos; senão "Descida de sexta à tarde". */
export function defaultTitle(started: number, mode: "descida" | "passeio", trackName?: string) {
  if (trackName) return trackName;
  const d = new Date(started);
  const h = d.getHours();
  const part = h < 6 ? "de madrugada" : h < 12 ? "de manhã" : h < 20 ? "à tarde" : "à noite";
  return `${mode === "descida" ? "Descida" : "Passeio"} de ${DAYS[d.getDay()]} ${part}`;
}

/** Como correu, numa palavra (escolhido no fim da volta). */
export const FEELS = ["Leve", "Bom ritmo", "Puxado", "No limite", "Caí"] as const;
