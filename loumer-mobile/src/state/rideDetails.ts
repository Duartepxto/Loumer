import { useSyncExternalStore } from "react";
import { kvGet, kvSet } from "./kv";

/*
 * O que escreves sobre uma volta depois de a gravar (como no Strava): nome, descrição,
 * a bike que levaste e se fica privada. Guardado no telemóvel, ao lado da gravação.
 */

export type RideDetails = { title?: string; notes?: string; bikeId?: string | null; feel?: 1 | 2 | 3 | 4 | 5; private?: boolean };

let all: Record<string, RideDetails> = kvGet<Record<string, RideDetails>>("rideDetails", {});
const subs = new Set<() => void>();

export const rideDetails = (id: number | string): RideDetails => all[String(id)] ?? {};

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
