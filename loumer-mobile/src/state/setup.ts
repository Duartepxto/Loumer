import { useSyncExternalStore } from "react";

/*
 * Setup de cada bike: pressões dos pneus e afinação da suspensão.
 * Por agora fica só em memória (demonstração); mais tarde guarda-se no telemóvel e na conta.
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

const store: Record<string, BikeSetup> = {
  bisonte: { frontPsi: 23, rearPsi: 25, forkSpring: "ar", forkRate: 92, forkSag: 20, forkRebound: 8, forkComp: 6, shockSpring: "mola", shockRate: 450, shockSag: 30, shockRebound: 9, shockComp: 5 },
  lince: { frontPsi: 22, rearPsi: 24, forkSpring: "ar", forkRate: 88, forkSag: 22, forkRebound: 9, forkComp: 5, shockSpring: "ar", shockRate: 210, shockSag: 30, shockRebound: 10, shockComp: 6 },
};

export const defaultSetup: BikeSetup = { frontPsi: 23, rearPsi: 25, forkSpring: "ar", forkRate: 90, forkSag: 20, forkRebound: 8, forkComp: 6, shockSpring: "ar", shockRate: 200, shockSag: 30, shockRebound: 9, shockComp: 6 };

const listeners = new Set<() => void>();

export function getSetup(id: string): BikeSetup {
  return store[id] ?? defaultSetup;
}

export function saveSetup(id: string, s: BikeSetup) {
  store[id] = s;
  listeners.forEach((l) => l());
}

/** Lê o setup de uma bike e volta a desenhar quando é guardado noutro ecrã. */
export function useSetup(id: string): BikeSetup {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => getSetup(id),
  );
}

/** Unidade da mola ou do ar, para mostrar ao lado do número. */
export const rateUnit = (part: "fork" | "shock", spring: Spring) => (spring === "ar" ? "psi" : part === "fork" ? "N/mm" : "lb/in");
