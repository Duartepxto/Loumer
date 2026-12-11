import { useSyncExternalStore } from "react";
import { kvGet, kvSet } from "./kv";
import type { BikeSetup } from "./setup";

/*
 * A tua garagem: as bikes que criaste, guardadas no telemóvel.
 * Começa vazia; a primeira bike que adicionas passa a ser a principal (vai para as gravações).
 */

export type GarageBike = {
  id: string;
  name: string;
  model: string;
  kind: "Downhill" | "Enduro" | "Trail";
  wheel: string;
  setup: BikeSetup;
  created: number;
};

let bikes: GarageBike[] = kvGet<GarageBike[]>("bikes", []);
const subs = new Set<() => void>();

function commit(next: GarageBike[]) {
  bikes = next;
  kvSet("bikes", bikes);
  subs.forEach((f) => f());
}

export const listBikes = () => bikes;
export const bikeById = (id: string | null | undefined) => bikes.find((b) => b.id === id);

export function addBike(b: Omit<GarageBike, "id" | "created">): GarageBike {
  const base = b.name.trim().toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "bike";
  let id = base;
  for (let n = 2; bikes.some((x) => x.id === id); n++) id = `${base}-${n}`;
  const bike = { ...b, name: b.name.trim() || "A minha bike", id, created: Date.now() };
  commit([...bikes, bike]);
  return bike;
}

export function updateBike(id: string, patch: Partial<Omit<GarageBike, "id" | "created">>) {
  commit(bikes.map((b) => (b.id === id ? { ...b, ...patch } : b)));
}

export function removeBike(id: string) {
  commit(bikes.filter((b) => b.id !== id));
}

/** As bikes da garagem; volta a desenhar quando mudam. */
export function useGarage(): GarageBike[] {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => bikes,
  );
}
