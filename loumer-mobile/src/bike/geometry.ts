import type { BikeConfig, FrameId } from "../state/bike";
import { frameKind } from "../state/bike";

/** Ponto de lado: x para a frente, y para cima, em metros. O pedaleiro está em (0, 0). */
export type P = [number, number];

/** Raio exterior do pneu para cada tamanho de roda. */
export const tyreR = (w: 29 | 27.5) => (w === 29 ? 0.37 : 0.355);

type FrameGeo = {
  headAngle: number; // graus, a partir do chão
  headTop: P; // topo do tubo de direção
  headLen: number;
  seatTop: P; // topo do tubo do selim
  rearAxle: P;
  /** Tubos do triângulo da frente (cada um é uma linha de pontos, curva se tiver mais de dois). */
  front: P[][];
  /** Escoras de trás, duplicadas dos dois lados. */
  rear: P[][];
  /** Peças de ligação (balancins), também dos dois lados. */
  links: P[][];
  shock: [P, P];
};

const g: Record<FrameId, FrameGeo> = {
  // Como a bike do Diogo: amortecedor dentro do triângulo, preso ao tubo de baixo e a um balancim.
  enduro: {
    headAngle: 64,
    headTop: [0.47, 0.63],
    headLen: 0.11,
    seatTop: [-0.1, 0.43],
    rearAxle: [-0.44, 0.03],
    front: [
      [[0.47, 0.6], [0.2, 0.42], [-0.06, 0.33]], // tubo de cima, a descer
      [[0.5, 0.54], [0.22, 0.25], [0.02, 0.02]], // tubo de baixo
      [[0.0, 0.0], [-0.1, 0.43]], // tubo do selim
      [[0.18, 0.4], [0.2, 0.2]], // escora do amortecedor
    ],
    rear: [
      [[-0.03, 0.06], [-0.44, 0.03]],
      [[-0.44, 0.03], [-0.25, 0.2], [-0.07, 0.33]],
    ],
    links: [[[-0.07, 0.33], [0.0, 0.36], [0.03, 0.31]]],
    shock: [[0.2, 0.2], [0.03, 0.31]],
  },
  // Amortecedor de pé, junto ao tubo do selim, ligado a duas bielas curtas.
  enduroUp: {
    headAngle: 64.5,
    headTop: [0.46, 0.62],
    headLen: 0.12,
    seatTop: [-0.1, 0.43],
    rearAxle: [-0.44, 0.03],
    front: [
      [[0.46, 0.59], [0.15, 0.45], [-0.075, 0.33]],
      [[0.49, 0.53], [0.2, 0.22], [0.03, 0.03]],
      [[0.0, 0.0], [-0.1, 0.43]],
    ],
    rear: [
      [[-0.06, 0.06], [-0.44, 0.03]],
      [[-0.44, 0.03], [-0.26, 0.19], [-0.09, 0.27]],
    ],
    links: [[[-0.09, 0.27], [-0.02, 0.3]], [[-0.06, 0.06], [0.02, 0.06]]],
    shock: [[0.03, 0.07], [0.06, 0.28]],
  },
  // Um só pivot: a escora de trás é uma peça que roda num ponto do tubo do selim.
  singlePivot: {
    headAngle: 64,
    headTop: [0.47, 0.62],
    headLen: 0.11,
    seatTop: [-0.1, 0.43],
    rearAxle: [-0.44, 0.03],
    front: [
      [[0.47, 0.59], [0.15, 0.47], [-0.075, 0.33]],
      [[0.5, 0.53], [0.22, 0.24], [0.02, 0.02]],
      [[0.0, 0.0], [-0.1, 0.43]],
    ],
    rear: [
      [[-0.03, 0.16], [-0.25, 0.08], [-0.44, 0.03]],
      [[-0.44, 0.03], [-0.2, 0.2], [-0.04, 0.24]],
    ],
    links: [[[-0.04, 0.24], [-0.03, 0.16]]],
    shock: [[0.25, 0.3], [-0.04, 0.24]],
  },
  // Downhill: direção mais deitada, selim baixo, amortecedor comprido debaixo do tubo de cima.
  dhHigh: {
    headAngle: 63,
    headTop: [0.46, 0.64],
    headLen: 0.12,
    seatTop: [-0.08, 0.36],
    rearAxle: [-0.45, 0.02],
    front: [
      [[0.46, 0.61], [0.2, 0.47], [-0.05, 0.31]],
      [[0.49, 0.54], [0.24, 0.26], [0.02, 0.02]],
      [[0.0, 0.0], [-0.08, 0.36]],
    ],
    rear: [
      [[0.02, 0.2], [-0.2, 0.11], [-0.45, 0.02]],
      [[-0.45, 0.02], [-0.22, 0.2], [-0.03, 0.34]],
    ],
    links: [[[-0.03, 0.34], [0.03, 0.39], [0.06, 0.36]]],
    shock: [[0.3, 0.4], [0.06, 0.36]],
  },
  // Downhill baixo: amortecedor quase deitado, perto do pedaleiro.
  dhLow: {
    headAngle: 63,
    headTop: [0.46, 0.64],
    headLen: 0.13,
    seatTop: [-0.08, 0.36],
    rearAxle: [-0.45, 0.02],
    front: [
      [[0.46, 0.6], [0.24, 0.42], [0.0, 0.3], [-0.06, 0.28]],
      [[0.5, 0.53], [0.28, 0.2], [0.04, 0.03]],
      [[0.0, 0.0], [-0.08, 0.36]],
    ],
    rear: [
      [[-0.04, 0.07], [-0.45, 0.02]],
      [[-0.45, 0.02], [-0.25, 0.17], [-0.06, 0.2]],
    ],
    links: [[[-0.06, 0.2], [0.02, 0.17], [0.04, 0.1]]],
    shock: [[0.27, 0.15], [0.04, 0.1]],
  },
};

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];

/** Calcula todas as posições da bike a partir da configuração. */
export function buildBike(c: BikeConfig) {
  const f = g[c.frame];
  const dh = frameKind(c.frame) === "dh";
  const a = (f.headAngle * Math.PI) / 180;
  const up: P = [-Math.cos(a), Math.sin(a)]; // eixo da direção, a subir para trás
  const headBottom = add(f.headTop, mul(up, -f.headLen));
  // Comprimento do garfo (eixo à coroa). A roda mais pequena sobe um pouco menos.
  const forkLen = (c.fork === "dual" ? 0.6 : 0.575) - (0.37 - tyreR(c.front));
  const frontAxle = add(headBottom, mul(up, -forkLen));
  const rearAxle = f.rearAxle;
  // Altura do pedaleiro ao chão: o pneu mais baixo toca no chão.
  const ground = Math.min(rearAxle[1] - tyreR(c.rear), frontAxle[1] - tyreR(c.front));
  const seatDir = sub(f.seatTop, [0, 0]);
  const seatN = mul(seatDir, 1 / Math.hypot(...seatDir));
  const postLen = dh ? 0.04 : 0.13;
  const saddle = add(f.seatTop, mul(seatN, postLen));
  const stemEnd = add(add(f.headTop, mul(up, c.fork === "dual" ? 0.06 : 0.03)), [0.045, 0.005]);
  return { f, dh, up, headBottom, frontAxle, rearAxle, ground, saddle, seatN, stemEnd, forkLen };
}
