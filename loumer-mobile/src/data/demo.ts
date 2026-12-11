/**
 * Exemplos da app (inventados, e marcados na interface com a etiqueta "Exemplo"):
 * 2 pistas nos montes de Braga, as tuas 3 descidas e 2 amigos com descidas próprias.
 * Recordes, classificações e melhores tempos são calculados a partir destas descidas, nada é solto.
 * O mapa por baixo é real; os traçados das pistas são inventados.
 * Tudo o que gravares com o telemóvel é real e não leva etiqueta.
 */
import type { Difficulty } from "../theme/tokens";
import { densify, seeded, type Pt } from "./geo";
import { METERS_PER_UNIT, altitudeAt } from "./terrain";

export type Feature = "Pedras" | "Raízes" | "Saltos" | "Curvas apertadas" | "Rápido" | "Técnico" | "Drop" | "Lama";

export type Sector = { name: string; from: number; to: number; features: Feature[] };

export type Report = {
  kind: "tree" | "mud" | "rock" | "ok";
  text: string;
  sector: number;
  ago: string;
  fresh: boolean;
  by: string;
};

export type Track = {
  id: string;
  name: string;
  difficulty: Difficulty;
  discipline: "Downhill" | "Enduro";
  lengthKm: number;
  dropM: number;
  expected: string;
  points: Pt[];
  sectors: Sector[];
  reports: Report[];
  riders: number;
  /** Melhor tempo da pista; nulo numa pista nova onde ainda ninguém desceu. */
  record: { name: string; time: number } | null;
  /** Zona onde fica a partida (nas de exemplo, um dos montes de Braga). */
  zone: string;
  /** Pista criada por ti a partir de uma gravação (guardada no telemóvel, não é exemplo). */
  mine?: boolean;
  created?: number;
};

export const tracks: Track[] = [
  {
    id: "linha-do-vale",
    name: "Linha do Vale",
    difficulty: "preta",
    discipline: "Downhill",
    lengthKm: 1.7,
    dropM: 210,
    expected: "3–4 min",
    points: [[674, 646], [707, 688], [762, 705], [770, 766], [831, 787], [824, 849], [868, 892], [843, 950], [874, 1000]],
    sectors: [
      { name: "Arranque", from: 0, to: 2, features: ["Rápido", "Curvas apertadas"] },
      { name: "Pedreira", from: 2, to: 4, features: ["Pedras", "Técnico"] },
      { name: "Raízes", from: 4, to: 6, features: ["Raízes", "Drop"] },
      { name: "Salto final", from: 6, to: 8, features: ["Saltos", "Rápido"] },
    ],
    reports: [],
    riders: 0,
    record: null,
    zone: "Sameiro",
  },
  {
    id: "curvas-do-pinhal",
    name: "Curvas do Pinhal",
    difficulty: "azul",
    discipline: "Enduro",
    lengthKm: 0.9,
    dropM: 110,
    expected: "2–3 min",
    points: [[686, 571], [711, 547], [704, 509], [742, 494], [739, 454], [773, 436], [770, 396], [800, 374]],
    sectors: [
      { name: "Bosque", from: 0, to: 2, features: ["Curvas apertadas"] },
      { name: "Bermas", from: 2, to: 5, features: ["Rápido", "Saltos"] },
      { name: "Descida ao ribeiro", from: 5, to: 7, features: ["Raízes"] },
    ],
    reports: [],
    riders: 0,
    record: null,
    zone: "Sameiro",
  },
];

export const trackById = (id: string) => tracks.find((t) => t.id === id) ?? tracks[0];

/** Perfil de altitude ao longo de uma pista, a partir das altitudes aproximadas do mapa real. */
export function elevationProfile(points: Pt[]): number[] {
  // Altitude conhecida em cada ponto da pista e, entre eles, uma descida contínua.
  const at = points.map(([x, y]) => altitudeAt(x, y));
  const out: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    for (let s = 0; s < 10; s++) out.push(Math.round(at[i] + ((at[i + 1] - at[i]) * s) / 10));
  }
  out.push(at[at.length - 1]);
  return out;
}

/* ---------- Amigos (exemplo) ---------- */

export type Friend = { id: string; name: string; short: string; ini: string; bike: string };

export const friends: Friend[] = [
  { id: "tiago", name: "Tiago Ferreira", short: "Tiago F.", ini: "TF", bike: "Downhill · 29”" },
  { id: "ines", name: "Inês Costa", short: "Inês C.", ini: "IC", bike: "Enduro · 29”" },
];

const DAY = 86400000;
/** Um instante há `days` dias, à hora indicada (os exemplos andam com o calendário). */
function ago(days: number, h: number, m: number) {
  const d = new Date(Date.now() - days * DAY);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

/** Uma descida de um amigo numa pista: tempo total e setores (a soma dos setores dá o total). */
export type FriendRun = { who: string; trackId: string; started: number; time: number; sectors: number[] };

export const friendRuns: FriendRun[] = [
  { who: "tiago", trackId: "linha-do-vale", started: ago(3, 10, 12), time: 204.9, sectors: [44.9, 54.6, 56.2, 49.2] },
  { who: "tiago", trackId: "curvas-do-pinhal", started: ago(10, 16, 40), time: 143.7, sectors: [40.1, 61.0, 42.6] },
  { who: "ines", trackId: "linha-do-vale", started: ago(1, 18, 5), time: 207.0, sectors: [45.3, 55.0, 57.1, 49.6] },
  { who: "ines", trackId: "curvas-do-pinhal", started: ago(5, 11, 30), time: 140.8, sectors: [39.0, 60.5, 41.3] },
];

/** Procura um amigo pelo id, pelo nome curto ("Inês C.") ou pelo nome inteiro. */
export const friendById = (id: string) => friends.find((f) => f.id === id || f.short === id || f.name === id);

/* ---------- As tuas descidas (exemplo) ---------- */

export type Ride = {
  id: string;
  trackId: string | null;
  title: string;
  started: number;
  when: string;
  group: "Esta semana" | "Semana passada" | "Mais antigas";
  trackTime: number | null;
  totalTime: number;
  movingTime: number;
  distanceKm: number;
  dropM: number;
  maxSpeed: number;
  avgSpeed: number;
  sectorTimes: number[];
  /** O teu melhor em cada setor nessa pista, contando todas as tuas descidas. */
  sectorBest: number[];
  /** Diferença para o teu melhor de antes dessa descida (nulo na primeira vez na pista). */
  deltaBest: number | null;
  pr: boolean;
  kind: "descida" | "passeio";
  speed: number[];
  altitude: number[];
  points: Pt[];
  example: true;
};

function series(seed: number, n: number, base: number, swing: number) {
  const r = seeded(seed);
  const out: number[] = [];
  let v = base * 0.4;
  for (let i = 0; i < n; i++) {
    const target = base + Math.sin(i / 5 + seed) * swing + (r() - 0.5) * swing;
    v += (target - v) * 0.35;
    out.push(Math.max(4, v));
  }
  out[0] = 3;
  out[n - 1] = 6;
  return out;
}

const WEEKDAY = ["Dom.", "Seg.", "Ter.", "Qua.", "Qui.", "Sex.", "Sáb."];
const MONTHS = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];

/** "Hoje · 17:42", "Ontem · 17:42", "Qua. · 11:05" ou "26 nov.". */
export function whenShort(ts: number) {
  const d = new Date(ts);
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
  const today0 = new Date();
  today0.setHours(0, 0, 0, 0);
  const days = Math.ceil((today0.getTime() - ts) / DAY);
  if (ts >= today0.getTime()) return `Hoje · ${hm}`;
  if (days <= 1) return `Ontem · ${hm}`;
  if (days < 7) return `${WEEKDAY[d.getDay()]} · ${hm}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

function weekStart0(now = Date.now()) {
  const d = new Date(now);
  const back = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime();
}

function groupOf(ts: number): Ride["group"] {
  const w = weekStart0();
  if (ts >= w) return "Esta semana";
  if (ts >= w - 7 * DAY) return "Semana passada";
  return "Mais antigas";
}

type Raw = { id: string; trackId: string; started: number; sectors: number[]; extra: number; maxSpeed: number; seed: number };

const raw: Raw[] = [
  { id: "r1", trackId: "linha-do-vale", started: ago(2, 17, 42), sectors: [47.4, 58.2, 60.4, 52.5], extra: 146, maxSpeed: 46.2, seed: 3 },
  { id: "r2", trackId: "curvas-do-pinhal", started: ago(2, 18, 20), sectors: [41.6, 63.6, 43.9], extra: 98, maxSpeed: 41.8, seed: 7 },
  { id: "r3", trackId: "linha-do-vale", started: ago(9, 11, 5), sectors: [48.6, 58.4, 62.9, 52.5], extra: 121, maxSpeed: 52.4, seed: 13 },
];

const round1 = (n: number) => Math.round(n * 10) / 10;

function build(x: Raw): Ride {
  const t = trackById(x.trackId);
  const trackTime = round1(x.sectors.reduce((a, b) => a + b, 0));
  const mine = raw.filter((o) => o.trackId === x.trackId);
  const sectorBest = x.sectors.map((_, i) => Math.min(...mine.map((o) => o.sectors[i])));
  const before = mine.filter((o) => o.started < x.started).map((o) => o.sectors.reduce((a, b) => a + b, 0));
  const prevBest = before.length ? Math.min(...before) : null;
  const altitude = elevationProfile(t.points);
  const speed = series(x.seed, altitude.length, x.maxSpeed * 0.62, x.maxSpeed * 0.28);
  speed[speed.indexOf(Math.max(...speed))] = x.maxSpeed;
  const total = trackTime + x.extra;
  return {
    id: x.id,
    trackId: x.trackId,
    title: t.name,
    started: x.started,
    when: whenShort(x.started),
    group: groupOf(x.started),
    trackTime,
    totalTime: total,
    movingTime: Math.round(total * 0.83),
    distanceKm: round1(t.lengthKm + 0.4),
    dropM: t.dropM + 22,
    maxSpeed: x.maxSpeed,
    avgSpeed: round1(t.lengthKm / (trackTime / 3600)),
    sectorTimes: x.sectors,
    sectorBest,
    deltaBest: prevBest === null ? null : round1(trackTime - prevBest),
    pr: prevBest === null || trackTime <= prevBest,
    kind: "descida",
    speed,
    altitude,
    points: t.points,
    example: true,
  };
}

export const rides: Ride[] = raw.map(build).sort((a, b) => b.started - a.started);

export const rideById = (id: string) => rides.find((r) => r.id === id) ?? rides[0];

/* ---------- Recordes e classificações (calculados a partir das descidas acima) ---------- */

export type Person = { name: string; ini: string; me?: boolean };
/** Todas as descidas numa pista: as tuas e as dos amigos. */
export function runsOn(trackId: string) {
  const mine = rides.filter((r) => r.trackId === trackId && r.trackTime !== null).map((r) => ({ who: "me", started: r.started, time: r.trackTime as number, sectors: r.sectorTimes }));
  return [...mine, ...friendRuns.filter((f) => f.trackId === trackId).map((f) => ({ who: f.who, started: f.started, time: f.time, sectors: f.sectors }))];
}

for (const t of tracks) {
  const all = runsOn(t.id);
  t.riders = new Set(all.map((r) => r.who)).size;
  const best = all.reduce<(typeof all)[number] | null>((a, b) => (a === null || b.time < a.time ? b : a), null);
  t.record = best ? { name: best.who === "me" ? "Tu" : (friendById(best.who)?.short ?? ""), time: best.time } : null;
}

const weekRides = rides.filter((r) => r.started >= weekStart0());

export const week = {
  days: ["S", "T", "Q", "Q", "S", "S", "D"],
  rides: [0, 1, 2, 3, 4, 5, 6].map((d) => weekRides.filter((r) => (new Date(r.started).getDay() + 6) % 7 === d).length),
  descents: weekRides.length,
  vsLast: weekRides.length - rides.filter((r) => r.group === "Semana passada").length,
  km: round1(weekRides.reduce((a, r) => a + r.distanceKm, 0)),
  dropM: weekRides.reduce((a, r) => a + r.dropM, 0),
  /** Tempo a descer, em segundos. */
  descending: Math.round(weekRides.reduce((a, r) => a + (r.trackTime ?? 0), 0)),
};

/** Estado dos trilhos hoje (demonstração: não vem de nenhuma estação nem de relatos reais). */
export const today = {
  place: "Braga",
  tempC: 11,
  ground: "seco" as "seco" | "húmido" | "lama",
  dryDays: 3,
  wind: "Vento 8 km/h",
  windKmh: 8,
  reports: 2,
  /** Estado de cada zona (demonstração). */
  zones: [
    { name: "Sameiro", ground: "Seco" as const },
    { name: "Bom Jesus", ground: "Seco" as const },
    { name: "Monte Frio", ground: "Húmido" as const },
  ],
};

/* ---------- Perfil e garagem ---------- */

export const user = {
  name: "Duarte",
  initials: "D",
  place: "Braga",
  discipline: "Downhill",
  stats: {
    descents: rides.length,
    dropKm: round1(rides.reduce((a, r) => a + r.dropM, 0) / 1000),
    maxSpeed: Math.max(...rides.map((r) => r.maxSpeed)),
  },
  friends: friends.map((f) => f.ini[0]),
}

/* ---------- Página da pista: acesso, condições e classificação ---------- */

export type Access = { kind: "pedal" | "estrada" | "empurrar"; text: string; climbKm: number; climbM: number; parking: string };

/** Como se chega à partida de cada pista (exemplo). */
export const trackAccess: Record<string, Access> = {
  "linha-do-vale": { kind: "estrada", text: "Estrada do Sameiro até ao parque do santuário. A partida fica 150 m a sul.", climbKm: 3.1, climbM: 230, parking: "Parque do Santuário do Sameiro" },
  "curvas-do-pinhal": { kind: "pedal", text: "Sobe pelo estradão florestal a partir da Cachada. Inclinação suave.", climbKm: 1.4, climbM: 110, parking: "Largo da Cachada" },
};

/** Estado do piso hoje numa pista: o da zona, a não ser que haja relato fresco de lama. */
export function trackGround(track: Track): "Seco" | "Húmido" | "Lama" {
  if (track.reports.some((r) => r.fresh && r.kind === "mud")) return "Lama";
  return today.zones.find((z) => z.name === track.zone)?.ground ?? "Seco";
}

export type MudRisk = "baixo" | "médio" | "alto";

/** Risco de lama: tempo seco, tipo de piso e relatos frescos de lama. */
export function mudRisk(track: Track): MudRisk {
  if (track.reports.some((r) => r.fresh && r.kind === "mud")) return "alto";
  const wetFeatures = track.sectors.some((s) => s.features.includes("Raízes") || s.features.includes("Lama"));
  if (today.ground === "lama") return "alto";
  if (today.ground === "húmido" || (wetFeatures && today.dryDays < 3)) return "médio";
  return wetFeatures && today.dryDays < 5 ? "médio" : "baixo";
}

/** Inclinação máxima entre dois pontos seguidos da pista, em %. */
export function maxGrade(track: Track): number {
  let max = 0;
  for (let i = 1; i < track.points.length; i++) {
    const [x0, y0] = track.points[i - 1];
    const [x1, y1] = track.points[i];
    const run = Math.hypot(x1 - x0, y1 - y0) * METERS_PER_UNIT;
    max = Math.max(max, (altitudeAt(x0, y0) - altitudeAt(x1, y1)) / run);
  }
  return Math.round(max * 100);
}

export type LeaderRow = { pos: number; name: string; time: number; me?: boolean; friend?: boolean; when: string };
export type LeaderScope = "geral" | "amigos" | "semana";

/** Classificação de uma pista: o melhor tempo de cada pessoa (tu e os amigos). "semana": só os últimos 7 dias. */
export function leaderboard(track: Track, scope: LeaderScope): LeaderRow[] {
  const since = scope === "semana" ? Date.now() - 7 * DAY : 0;
  const best = new Map<string, { time: number; started: number }>();
  for (const r of runsOn(track.id)) {
    if (r.started < since) continue;
    const cur = best.get(r.who);
    if (!cur || r.time < cur.time) best.set(r.who, { time: r.time, started: r.started });
  }
  return [...best.entries()]
    .map(([who, b]) => ({
      name: who === "me" ? user.name : (friendById(who)?.short ?? who),
      time: b.time,
      me: who === "me",
      friend: who !== "me",
      when: whenShort(b.started).split(" · ")[0].toLowerCase(),
    }))
    .sort((a, b) => a.time - b.time)
    .map((r, i) => ({ ...r, pos: i + 1 }));
}

export type Setup = {
  frontPsi: number;
  rearPsi: number;
  forkPsi: number;
  forkSag: number;
  forkRebound: number;
  forkLsc: number;
  shockSag: number;
  shockRebound: number;
  shockLsc: number;
};

/* ---------- Formatação ---------- */

export function clock(raw: number, tenths = false): string {
  // Arredonda às décimas primeiro, para 220,4999… aparecer como 3:40,5.
  const seconds = Math.round(raw * 10) / 10;
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}:${String(m % 60).padStart(2, "0")}:${String(Math.floor(s)).padStart(2, "0")}`;
  }
  const whole = Math.floor(s);
  const base = `${m}:${String(whole).padStart(2, "0")}`;
  return tenths ? `${base},${Math.floor((s - whole) * 10)}` : base;
}

export const num = (n: number, d = 1) => n.toFixed(d).replace(".", ",");
export const delta = (s: number) => `${s > 0 ? "+" : s < 0 ? "−" : "±"}${num(Math.abs(s))} s`;
