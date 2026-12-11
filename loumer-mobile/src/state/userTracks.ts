import { useSyncExternalStore } from "react";
import type { Pt } from "../data/geo";
import { tracks, type Track } from "../data/demo";
import { METERS_PER_UNIT, altitudeAt, places } from "../data/terrain";
import type { Difficulty } from "../theme/tokens";
import { detectRuns, type Sample } from "./detect";
import { kvGet, kvSet } from "./kv";
import { listRides, rideSamples, setRuns } from "./myRides";

/*
 * Pistas criadas por ti a partir de um troço de uma gravação.
 * Ficam guardadas no telemóvel e juntam-se à lista de pistas da app, por isso aparecem
 * no Explorar, têm página própria e passam a ser detetadas nas gravações.
 * Quando crias ou apagas uma, todas as tuas voltas são analisadas outra vez.
 */

let mine: Track[] = kvGet<Track[]>("myTracks", []);
let version = 0;
const subs = new Set<() => void>();

/** Põe as tuas pistas na lista de pistas da app (as de exemplo ficam à frente). */
function sync() {
  for (let i = tracks.length - 1; i >= 0; i--) if (tracks[i].mine) tracks.splice(i, 1);
  tracks.push(...mine);
}
sync();

function changed() {
  kvSet("myTracks", mine);
  sync();
  version++;
  subs.forEach((f) => f());
}

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) * METERS_PER_UNIT;

/** Distância acumulada (m) ao longo dos pontos. */
export function cumulative(pts: Pt[]) {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + dist(pts[i - 1], pts[i]));
  return out;
}

/** Setores mais curtos do que isto confundem as portas (cada porta tem 35 m de raio). */
export const MIN_SECTOR_M = 120;
export const MIN_TRACK_M = 200;

export type NewTrack = { name: string; difficulty: Difficulty; discipline: "Downhill" | "Enduro"; sectors: number };

/** Nome da zona: o sítio conhecido mais perto da partida, se estiver a menos de 5 km. */
function zoneOf(p: Pt) {
  const near = places.map((pl) => ({ name: pl.name, m: dist(p, [pl.x, pl.y]) })).sort((a, b) => a.m - b.m)[0];
  return near && near.m < 5000 ? near.name : "Criada por ti";
}

/**
 * Cria a pista com o troço [a, b] dos pontos da gravação.
 * Os pontos ficam a cada ~12 m e os setores dividem a pista em partes de igual distância.
 */
export function createTrack(samples: Sample[], a: number, b: number, info: NewTrack): Track {
  const seg = samples.slice(a, b + 1);
  const pts: Pt[] = [];
  const alts: number[] = [];
  for (const s of seg) {
    const p: Pt = [s.x, s.y];
    if (!pts.length || dist(pts[pts.length - 1], p) >= 12) {
      pts.push(p);
      alts.push(s.alt ?? altitudeAt(s.x, s.y));
    }
  }
  const lastS = seg[seg.length - 1];
  const last: Pt = [lastS.x, lastS.y];
  if (dist(pts[pts.length - 1], last) > 1) {
    pts.push(last);
    alts.push(lastS.alt ?? altitudeAt(lastS.x, lastS.y));
  }
  const cum = cumulative(pts);
  const total = cum[cum.length - 1];
  const n = Math.max(1, Math.min(info.sectors, Math.floor(total / MIN_SECTOR_M)));
  const cuts = [0];
  for (let k = 1; k < n; k++) {
    const want = (total * k) / n;
    let i = cuts[cuts.length - 1] + 1;
    while (i < pts.length - 2 && cum[i] < want) i++;
    cuts.push(i);
  }
  cuts.push(pts.length - 1);
  // Desnível: soma das descidas maiores do que 2 m, como na gravação.
  let drop = 0;
  let ref = alts[0];
  for (const h of alts) {
    if (ref - h > 2) {
      drop += ref - h;
      ref = h;
    } else if (h > ref) ref = h;
  }
  const secs = (lastS.t - seg[0].t) / 1000;
  const track: Track = {
    id: `minha-${Date.now().toString(36)}`,
    name: info.name.trim() || "A minha pista",
    difficulty: info.difficulty,
    discipline: info.discipline,
    lengthKm: Math.round(total / 10) / 100,
    dropM: Math.round(drop),
    expected: secs > 0 ? `≈ ${Math.max(1, Math.round(secs / 60))} min` : "",
    points: pts,
    sectors: cuts.slice(0, -1).map((from, k) => ({ name: `Setor ${k + 1}`, from, to: cuts[k + 1], features: [] })),
    reports: [],
    riders: 1,
    record: null,
    zone: zoneOf(pts[0]),
    mine: true,
    created: Date.now(),
  };
  mine = [...mine, track];
  redetect();
  return track;
}

export function renameTrack(id: string, patch: Partial<Pick<Track, "name" | "difficulty" | "discipline">>) {
  mine = mine.map((t) => (t.id === id ? { ...t, ...patch } : t));
  changed();
}

export function removeTrack(id: string) {
  mine = mine.filter((t) => t.id !== id);
  redetect();
}

/** Volta a procurar pistas em todas as tuas gravações e atualiza o teu recorde em cada pista tua. */
function redetect() {
  sync();
  for (const ride of listRides()) {
    const s = rideSamples(ride.id);
    if (s.length < 5) continue;
    setRuns(ride.id, detectRuns(s, tracks));
  }
  refreshRecords();
}

/** O teu melhor tempo em cada pista tua passa a ser o recorde dela. Chamar depois de gravar ou apagar uma volta. */
export function refreshRecords() {
  if (!mine.length) return;
  const all = listRides();
  mine = mine.map((t) => {
    let best: number | null = null;
    for (const r of all) for (const run of r.runs) if (run.trackId === t.id && !run.manual && (best === null || run.time < best)) best = run.time;
    return { ...t, record: best === null ? null : { name: "Tu", time: best } };
  });
  changed();
}

export const myTracks = () => mine;

/** Muda sempre que crias, mudas ou apagas uma pista: para os ecrãs com listas de pistas. */
export function useTracksVersion(): number {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => version,
  );
}
