import { bikeById, updateBike, useGarage } from "./garage";

/*
 * Setup de cada bike: pressões dos pneus e afinação da suspensão.
 * Fica guardado com a bike, na garagem do telemóvel.
 */

export type Spring = "ar" | "mola";

export type BikeSetup = {
  frontPsi: number;
  rearPsi: number;
  forkSpring: Spring;
  /** psi se for ar, N/mm se for mola. */
  forkRate: number;
  forkSag: number;
  forkRebound: number;
  forkComp: number;
  shockSpring: Spring;
  /** psi se for ar, lb/in se for mola. */
  shockRate: number;
  shockSag: number;
  shockRebound: number;
  shockComp: number;
};

export const defaultSetup: BikeSetup = { frontPsi: 23, rearPsi: 25, forkSpring: "ar", forkRate: 90, forkSag: 20, forkRebound: 8, forkComp: 6, shockSpring: "ar", shockRate: 200, shockSag: 30, shockRebound: 9, shockComp: 6 };

export function getSetup(id: string): BikeSetup {
  return bikeById(id)?.setup ?? defaultSetup;
}

export function saveSetup(id: string, s: BikeSetup) {
  updateBike(id, { setup: s });
}

/** Lê o setup de uma bike e volta a desenhar quando é guardado noutro ecrã. */
export function useSetup(id: string): BikeSetup {
  useGarage();
  return getSetup(id);
}

/** Unidade da mola ou do ar, para mostrar ao lado do número. */
export const rateUnit = (part: "fork" | "shock", spring: Spring) => (spring === "ar" ? "psi" : part === "fork" ? "N/mm" : "lb/in");
