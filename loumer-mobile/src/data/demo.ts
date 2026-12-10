/**
 * Dados de demonstração. Nenhum destes valores foi medido: pistas, descidas,
 * relatos e setup são exemplos para validar o design. A interface marca-os como demonstração.
 * O mapa por baixo é real (montes de Braga); os traçados das pistas são inventados.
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
  /** Zona dos montes de Braga onde fica a partida. */
  zone: "Sameiro" | "Bom Jesus" | "Monte Frio";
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
    reports: [
      { kind: "tree", text: "Dá para passar pela esquerda", sector: 2, ago: "há 2 h", fresh: true, by: "Ana R." },
      { kind: "mud", text: "Lama na zona das raízes depois da chuva.", sector: 2, ago: "há 5 dias", fresh: false, by: "João P." },
    ],
    riders: 214,
    record: { name: "Rui Machado", time: 201.4 },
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
    reports: [{ kind: "ok", text: "Piso seco e bermas em bom estado.", sector: 1, ago: "ontem", fresh: true, by: "Marta L." }],
    riders: 388,
    record: { name: "Inês R.", time: 140.8 },
    zone: "Sameiro",
  },
  {
    id: "pedra-solta",
    name: "Pedra Solta",
    difficulty: "vermelha",
    discipline: "Downhill",
    lengthKm: 1.3,
    dropM: 190,
    expected: "3–4 min",
    points: [[471, 857], [503, 901], [560, 916], [564, 976], [614, 1006], [619, 1067], [664, 1100]],
    sectors: [
      { name: "Lajes", from: 0, to: 2, features: ["Pedras", "Drop"] },
      { name: "Canal", from: 2, to: 4, features: ["Técnico", "Pedras"] },
      { name: "Saída", from: 4, to: 6, features: ["Rápido"] },
    ],
    reports: [{ kind: "rock", text: "Pedras soltas no canal. Atenção à linha da direita.", sector: 1, ago: "há 12 dias", fresh: false, by: "Rui C." }],
    riders: 97,
    record: { name: "Tiago S.", time: 178.2 },
    zone: "Monte Frio",
  },
  {
    id: "trilho-dos-moinhos",
    name: "Trilho dos Moinhos",
    difficulty: "verde",
    discipline: "Enduro",
    lengthKm: 2.4,
    dropM: 160,
    expected: "6–8 min",
    points: [[429, 843], [374, 890], [369, 966], [304, 1010], [304, 1088], [242, 1133], [214, 1200]],
    sectors: [
      { name: "Moinho de cima", from: 0, to: 3, features: ["Curvas apertadas"] },
      { name: "Ribeira", from: 3, to: 6, features: ["Rápido"] },
    ],
    reports: [],
    riders: 542,
    record: null,
    zone: "Monte Frio",
  },
  {
    id: "raizes-do-bom-jesus",
    name: "Raízes do Bom Jesus",
    difficulty: "pro",
    discipline: "Enduro",
    lengthKm: 0.8,
    dropM: 160,
    expected: "2 min",
    points: [[500, 157], [468, 183], [455, 225], [408, 221], [383, 259], [343, 271]],
    sectors: [
      { name: "Raizame", from: 0, to: 2, features: ["Raízes", "Técnico"] },
      { name: "Escadas", from: 2, to: 4, features: ["Drop", "Pedras"] },
      { name: "Pinhal baixo", from: 4, to: 5, features: ["Rápido"] },
    ],
    reports: [{ kind: "mud", text: "Muito escorregadio nas raízes.", sector: 0, ago: "há 3 dias", fresh: true, by: "Sofia B." }],
    riders: 156,
    record: { name: "Pedro A.", time: 115.2 },
    zone: "Bom Jesus",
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

/* ---------- Descidas ---------- */

export type Ride = {
  id: string;
  trackId: string | null;
  title: string;
  when: string;
  group: "Esta semana" | "Semana passada" | "Novembro";
  trackTime: number | null;
  totalTime: number;
  movingTime: number;
  distanceKm: number;
  dropM: number;
  maxSpeed: number;
  avgSpeed: number;
  sectorTimes: number[];
  sectorBest: number[];
  deltaBest: number | null;
  pr: boolean;
  kind: "descida" | "passeio";
  speed: number[];
  altitude: number[];
  points: Pt[];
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

function ride(
  id: string,
  trackId: string | null,
  when: string,
  group: Ride["group"],
  trackTime: number | null,
  extra: number,
  sectorTimes: number[],
  sectorBest: number[],
  maxSpeed: number,
  seed: number,
  kind: Ride["kind"] = "descida",
  title?: string,
): Ride {
  const t = trackId ? trackById(trackId) : tracks[1];
  const pts = trackId
    ? t.points
    : ([[343, 271], [383, 259], [455, 225], [500, 157], [540, 330], [545, 480], [600, 540], [674, 646], [762, 705], [831, 787], [868, 892], [874, 1000], [820, 1120], [771, 1229]] as Pt[]);
  const altitude = elevationProfile(pts);
  const speed = series(seed, altitude.length, maxSpeed * 0.62, maxSpeed * 0.28);
  const peak = speed.indexOf(Math.max(...speed));
  speed[peak] = maxSpeed;
  const total = (trackTime ?? 0) + extra;
  const sum = sectorTimes.reduce((a, b) => a + b, 0);
  const best = sectorBest.reduce((a, b) => a + b, 0);
  return {
    id,
    trackId,
    title: title ?? t.name,
    when,
    group,
    trackTime,
    totalTime: total,
    movingTime: Math.round(total * 0.83),
    distanceKm: trackId ? t.lengthKm + 0.4 : 9.8,
    dropM: trackId ? t.dropM + 22 : 812,
    maxSpeed,
    avgSpeed: Math.round(((trackId ? t.lengthKm : 9.8) / ((trackTime ?? total) / 3600)) * 10) / 10,
    sectorTimes,
    sectorBest,
    deltaBest: trackId ? Math.round((sum - best) * 10) / 10 : null,
    pr: trackId ? sum <= best : false,
    kind,
    speed,
    altitude,
    points: pts,
  };
}

export const rides: Ride[] = [
  ride("r1", "linha-do-vale", "Ontem · 17:42", "Esta semana", 218.5, 146, [47.4, 58.2, 60.4, 52.5], [48.2, 57.9, 62.3, 52.1], 46, 3),
  ride("r2", "pedra-solta", "Ontem · 18:42", "Esta semana", 189.9, 98, [58.8, 74.6, 56.5], [57.1, 70.2, 55.0], 54.1, 7),
  ride("r3", null, "Sáb. · 09:30", "Esta semana", null, 2460, [], [], 61.4, 11, "passeio", "Volta do Sameiro"),
  ride("r4", "linha-do-vale", "Sáb. · 11:05", "Esta semana", 222.4, 121, [48.6, 58.4, 62.9, 52.5], [48.2, 57.9, 62.3, 52.1], 56.9, 13),
  ride("r5", "curvas-do-pinhal", "Qua. 26 nov.", "Semana passada", 149.1, 204, [41.6, 63.6, 43.9], [40.5, 62.9, 43.2], 49.7, 17),
  ride("r6", "raizes-do-bom-jesus", "Seg. 24 nov.", "Semana passada", 120.7, 88, [44.5, 48.2, 28.0], [43.4, 47.2, 27.8], 47.2, 19),
  ride("r7", "linha-do-vale", "16 nov.", "Novembro", 229.8, 133, [49.3, 59.6, 66.8, 54.1], [48.2, 57.9, 62.3, 52.1], 55.0, 23),
];

export const rideById = (id: string) => rides.find((r) => r.id === id) ?? rides[0];

export const week = {
  days: ["S", "T", "Q", "Q", "S", "S", "D"],
  rides: [1, 0, 2, 0, 1, 3, 0],
  descents: 7,
  vsLast: 2,
  km: 12.4,
  dropM: 1480,
  /** Tempo a descer, em segundos. */
  descending: 1491,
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
  stats: { descents: 128, dropKm: 46.2, maxSpeed: 61.4 },
  friends: ["R", "J", "M", "T", "S"],
};

/* ---------- Página da pista: acesso, condições e classificação ---------- */

export type Access = { kind: "pedal" | "estrada" | "empurrar"; text: string; climbKm: number; climbM: number; parking: string };

/** Como se chega à partida de cada pista (demonstração). */
export const trackAccess: Record<string, Access> = {
  "linha-do-vale": { kind: "estrada", text: "Estrada do Sameiro até ao parque do santuário. A partida fica 150 m a sul.", climbKm: 3.1, climbM: 230, parking: "Parque do Santuário do Sameiro" },
  "curvas-do-pinhal": { kind: "pedal", text: "Sobe pelo estradão florestal a partir da Cachada. Inclinação suave.", climbKm: 1.4, climbM: 110, parking: "Largo da Cachada" },
  "pedra-solta": { kind: "pedal", text: "Estradão da Falperra até ao Monte Frio. Último troço com pedra solta.", climbKm: 2.2, climbM: 190, parking: "Santa Marta da Falperra" },
  "trilho-dos-moinhos": { kind: "pedal", text: "Mesmo acesso do Monte Frio. Partida junto ao marco geodésico.", climbKm: 2.2, climbM: 150, parking: "Santa Marta da Falperra" },
  "raizes-do-bom-jesus": { kind: "empurrar", text: "Elevador do Bom Jesus ou escadório a pé, com a bike pela mão. Partida no topo, a poente.", climbKm: 0.9, climbM: 160, parking: "Tenões, junto ao elevador" },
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

const riders = [
  { name: "Tiago S.", friend: true },
  { name: "Inês R.", friend: false },
  { name: "Rita M.", friend: true },
  { name: "João P.", friend: true },
  { name: "Marta L.", friend: true },
  { name: "Rui C.", friend: false },
  { name: "Ana F.", friend: false },
  { name: "Sofia B.", friend: false },
  { name: "Pedro A.", friend: false },
  { name: "Miguel T.", friend: false },
];

/**
 * Classificação de uma pista (demonstração). O 1.º lugar é o recorde da pista;
 * o teu tempo é a tua melhor descida guardada nessa pista.
 */
export function leaderboard(track: Track, scope: LeaderScope): LeaderRow[] {
  if (!track.record) return [];
  const record = track.record;
  const r = seeded(track.id.length * 97 + track.riders);
  const whens = ["hoje", "ontem", "sáb.", "há 4 dias", "há 1 semana", "há 2 semanas", "em outubro"];
  const others = riders
    .filter((p) => p.name !== record.name)
    .map((p, i) => ({ ...p, time: record.time * (1.02 + r() * 0.22), when: whens[Math.floor(r() * whens.length)], i }));
  const all: Omit<LeaderRow, "pos">[] = [
    { name: record.name, time: record.time, friend: riders.find((p) => p.name === record.name)?.friend, when: "em outubro" },
    ...others,
  ];
  const mine = rides.filter((x) => x.trackId === track.id && x.trackTime !== null).map((x) => x.trackTime as number);
  if (mine.length) all.push({ name: user.name, time: Math.min(...mine), me: true, when: "hoje" });
  const pick = all.filter((p) =>
    scope === "geral" ? true : scope === "amigos" ? p.friend || p.me : ["hoje", "ontem", "sáb.", "há 4 dias"].includes(p.when),
  );
  return pick.sort((a, b) => a.time - b.time).map((p, i) => ({ ...p, pos: i + 1 }));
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

export const bike = {
  name: "Bronze DH",
  kind: "Downhill · 29”",
  travel: "200 / 200 mm",
  setup: {
    frontPsi: 23,
    rearPsi: 26,
    forkPsi: 92,
    forkSag: 22,
    forkRebound: 8,
    forkLsc: 6,
    shockSag: 30,
    shockRebound: 9,
    shockLsc: 4,
  } satisfies Setup,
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
