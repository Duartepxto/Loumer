import { useSyncExternalStore } from "react";
import type { Pt } from "../data/geo";
import type { RideSummary } from "./recording";
import type { MyRide } from "./myRidesShared";
import type { Run } from "./detect";

/*
 * No browser não há GPS nem base de dados: as gravações simuladas ficam só em memória
 * (desaparecem ao recarregar) e marcadas como demo.
 */
let rides: MyRide[] = [];
const trails = new Map<number, Pt[]>();
let nextId = 1;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export const listRides = () => rides;

export function saveRide(s: RideSummary, mode: "descida" | "passeio", trail: Pt[]): number | null {
  const id = nextId++;
  trails.set(id, trail);
  rides = [{ id, started: Date.now() - s.seconds * 1000, mode, seconds: s.seconds, movingSeconds: s.movingSeconds, distanceM: s.distanceM, dropM: s.dropM, maxSpeed: s.maxSpeed, points: s.points, demo: true, runs: s.runs }, ...rides];
  notify();
  return id;
}

/** Junta uma pista a uma volta já guardada (associação feita por ti). */
export function addRun(rideId: number, run: Run) {
  rides = rides.map((r) => (r.id === rideId ? { ...r, runs: [...r.runs, run] } : r));
  notify();
}

export const rideTrail = (id: number) => trails.get(id) ?? [];

export function deleteRide(id: number) {
  rides = rides.filter((r) => r.id !== id);
  trails.delete(id);
  notify();
}

export function useMyRides(): MyRide[] {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), listRides, listRides);
}
