import { densify, type Pt } from "../data/geo";
import { METERS_PER_UNIT } from "../data/terrain";
import type { Track } from "../data/demo";

/*
 * Deteção de pistas numa gravação.
 * Cada pista tem "portas": a partida, o fim de cada setor e a meta. Procura-se no percurso
 * gravado a passagem por cada porta, por ordem. Para contar, o percurso tem de seguir o traçado
 * (pelo menos 80 % dos pontos da pista com um ponto gravado a menos de 30 m).
 * O tempo é o instante na meta menos o instante na partida; os setores são entre portas.
 * Se desceres a mesma pista várias vezes na mesma gravação, conta cada descida.
 */

export type Sample = { x: number; y: number; t: number };
/**
 * Uma descida de uma pista. `manual`: associada por ti dentro da volta (não passou pelas portas),
 * por isso não tem setores e o tempo é o da gravação inteira; não entra nos melhores tempos.
 */
export type Run = { trackId: string; started: number; time: number; sectors: number[]; manual?: boolean };

/** Raio das portas (partida, setores, meta). */
const GATE_M = 35;
/** Distância máxima ao traçado para um ponto da pista contar como seguido. */
const FOLLOW_M = 30;
const MIN_FOLLOW = 0.8;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) * METERS_PER_UNIT;

/** Primeira passagem por uma porta a partir do índice `from`: o ponto mais perto dentro dessa visita. */
function pass(s: Sample[], gate: Pt, from: number): number {
  const g = { x: gate[0], y: gate[1] };
  let best = -1;
  let bestD = Infinity;
  for (let i = from; i < s.length; i++) {
    const d = dist(s[i], g);
    if (d < GATE_M) {
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    } else if (best >= 0) break; // saiu da porta: a visita acabou
  }
  return best;
}

function follows(s: Sample[], path: Pt[], a: number, b: number) {
  const seg = s.slice(a, b + 1);
  let ok = 0;
  for (const p of path) {
    const q = { x: p[0], y: p[1] };
    if (seg.some((x) => dist(x, q) < FOLLOW_M)) ok++;
  }
  return ok / path.length;
}

export function detectRuns(samples: Sample[], tracks: Track[]): Run[] {
  const runs: Run[] = [];
  if (samples.length < 5) return runs;
  for (const track of tracks) {
    const gates: Pt[] = [track.points[0], ...track.sectors.map((sec) => track.points[sec.to])];
    const path = densify(track.points, 6);
    let from = 0;
    // Pode haver várias descidas da mesma pista.
    while (from < samples.length) {
      const idx: number[] = [];
      let at = from;
      for (const g of gates) {
        const i = pass(samples, g, at);
        if (i < 0) break;
        idx.push(i);
        at = i + 1;
      }
      if (idx.length !== gates.length) break;
      const a = idx[0];
      const b = idx[idx.length - 1];
      if (follows(samples, path, a, b) >= MIN_FOLLOW) {
        const t = idx.map((i) => samples[i].t);
        runs.push({
          trackId: track.id,
          started: t[0],
          time: (t[t.length - 1] - t[0]) / 1000,
          sectors: t.slice(1).map((v, k) => (v - t[k]) / 1000),
        });
      }
      from = b + 1;
    }
  }
  return runs.sort((x, y) => x.started - y.started);
}
