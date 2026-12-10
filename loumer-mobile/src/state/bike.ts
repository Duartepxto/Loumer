import { useSyncExternalStore } from "react";

/** Estilos de quadro. Os de enduro e os de downhill têm geometria diferente. */
export type FrameId = "enduro" | "enduroUp" | "singlePivot" | "dhHigh" | "dhLow";
export type Wheel = 29 | 27.5;

export type BikeConfig = {
  name: string;
  frame: FrameId;
  fork: "single" | "dual";
  shock: "coil" | "air";
  front: Wheel;
  rear: Wheel;
  frameColor: string;
  forkColor: string;
  springColor: string;
  rimColor: string;
};

export const frames: { id: FrameId; kind: "enduro" | "dh"; name: string; note: string }[] = [
  { id: "enduro", kind: "enduro", name: "Enduro clássico", note: "Amortecedor dentro do triângulo" },
  { id: "enduroUp", kind: "enduro", name: "Enduro de pé", note: "Amortecedor vertical, baixo" },
  { id: "singlePivot", kind: "enduro", name: "Pivot simples", note: "Um só ponto de rotação" },
  { id: "dhHigh", kind: "dh", name: "Downhill alto", note: "Amortecedor por baixo do tubo" },
  { id: "dhLow", kind: "dh", name: "Downhill baixo", note: "Amortecedor deitado junto ao pedaleiro" },
];

export const frameKind = (f: FrameId) => frames.find((x) => x.id === f)!.kind;

export const palette = {
  frame: ["#16191A", "#F2D13A", "#2F5D46", "#2E5BA8", "#E2641E", "#E9EAE4", "#8A9095"],
  fork: ["#16191A", "#E2641E", "#E9EAE4", "#8A9095"],
  spring: ["#E2641E", "#F2D13A", "#16191A", "#C8332E"],
  rim: ["#16191A", "#8A9095", "#F2D13A", "#C8332E"],
};

/** A bike de demonstração: parecida com a do Diogo (enduro preta, 29 à frente e atrás). */
let state: BikeConfig = {
  name: "Bisonte",
  frame: "enduro",
  fork: "single",
  shock: "air",
  front: 29,
  rear: 29,
  frameColor: "#16191A",
  forkColor: "#16191A",
  springColor: "#E2641E",
  rimColor: "#16191A",
};
const subs = new Set<() => void>();

export function setBike(next: BikeConfig) {
  state = next;
  subs.forEach((f) => f());
}

export function useBike() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );
}
