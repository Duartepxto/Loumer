import { densify, type Pt } from "../data/geo";
import { METERS_PER_UNIT } from "../data/terrain";
import type { Track } from "../data/demo";

/*
 * Deteção de pistas numa gravação.
 * Cada pista tem "portas": a partida, o fim de cada setor e a meta (a porta k abre o setor k).
 * Percorre-se a gravação e, sempre que passas por uma porta:
 *  - se o setor anterior estava a contar, fecha-o com esse tempo (um setor completo);
 *  - o setor que começa nessa porta recomeça do zero. Se passares duas vezes pelo início de
 *    um setor sem o acabar, a primeira passagem é descartada.
 * A volta conta da última passagem pela partida até à meta, com o tempo todo (paragens,
 * voltas atrás, repetições). Para contar, todos os setores têm de ter sido completos e o
 * percurso tem de seguir o traçado (80 % dos pontos da pista a menos de 30 m).
 * Em cada setor guarda-se o teu melhor tempo completo nessa volta: a soma deles é a
 * "volta potencial". Se não houve repetições, a soma é igual ao tempo da volta.
 */

/** Um ponto da gravação no mapa, com o instante (ms) e, se houver, a altitude (m). */
export type Sample = { x: number; y: number; t: number; alt?: number };
/**
 * Uma descida de uma pista. `manual`: associada por ti dentro da volta (não passou pelas portas),
 * por isso não tem setores e o tempo é o da gravação inteira; não entra nos melhores tempos.
 */
export type Run = { trackId: string; started: number; time: number; sectors: number[]; manual?: boolean };

/** Volta potencial: a soma dos melhores setores completos. Só interessa se ficar abaixo do tempo da volta. */
export function potential(run: Run): number | null {
  if (run.manual || !run.sectors.length) return null;
  const sum = run.sectors.reduce((a, b) => a + b, 0);
  return run.time - sum >= 0.5 ? sum : null;
}

/** Raio das portas (partida, setores, meta). */
const GATE_M = 35;
/** Distância máxima ao traçado para um ponto da pista contar como seguido. */
const FOLLOW_M = 30;
const MIN_FOLLOW = 0.8;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) * METERS_PER_UNIT;

type Visit = { gate: number; i: number };

/** Todas as passagens por portas, por ordem: em cada visita, o ponto mais perto da porta. */
function visits(s: Sample[], gates: Pt[]): Visit[] {
  const out: Visit[] = [];
  gates.forEach((gp, gate) => {
    const g = { x: gp[0], y: gp[1] };
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i <= s.length; i++) {
      const d = i < s.length ? dist(s[i], g) : Infinity;
      if (d < GATE_M) {
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      } else if (best >= 0) {
        out.push({ gate, i: best }); // saiu da porta: a visita acabou
        best = -1;
        bestD = Infinity;
      }
    }
  });
  return out.sort((a, b) => a.i - b.i || a.gate - b.gate);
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
    const n = track.sectors.length;
    const path = densify(track.points, 6);
    let lapStart = -1; // índice da amostra da última passagem pela partida
    let open: number[] = new Array(n).fill(-1); // onde começou cada setor a contar
    let best: number[] = new Array(n).fill(Infinity); // melhor tempo completo de cada setor nesta volta
    for (const v of visits(samples, gates)) {
      const t = samples[v.i].t;
      // Fecha o setor que acaba nesta porta, se estava a contar.
      if (v.gate > 0 && open[v.gate - 1] >= 0) {
        const k = v.gate - 1;
        best[k] = Math.min(best[k], (t - samples[open[k]].t) / 1000);
        open[k] = -1;
      }
      if (v.gate === 0) {
        // Nova partida: o que estava para trás deixa de contar.
        lapStart = v.i;
        open = new Array(n).fill(-1);
        best = new Array(n).fill(Infinity);
      }
      if (v.gate < n) open[v.gate] = v.i; // o setor que começa aqui recomeça
      if (v.gate === n && lapStart >= 0 && best.every((x) => x < Infinity)) {
        if (follows(samples, path, lapStart, v.i) >= MIN_FOLLOW) {
          runs.push({ trackId: track.id, started: samples[lapStart].t, time: (t - samples[lapStart].t) / 1000, sectors: [...best] });
        }
        lapStart = -1;
        open = new Array(n).fill(-1);
        best = new Array(n).fill(Infinity);
      }
    }
  }
  return runs.sort((x, y) => x.started - y.started);
}
