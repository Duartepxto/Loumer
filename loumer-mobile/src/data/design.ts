/**
 * Conteúdo de demonstração que vem do design (nomes, textos, classificações).
 * Nada disto foi medido. Para a Linha do Vale usa os valores exatos do design;
 * para as outras pistas faz contas simples a partir de demo.ts.
 */
import { clock, leaderboard, rides, trackAccess, type LeaderScope, type Track } from "./demo";

export type Board = { name: string; ini: string; time: string; sub: string; rank: string; me?: boolean } | "sep";
export type AccessLine = { icon: "bike" | "van" | "parking"; title: string; sub: string; directions?: boolean };
export type Cond = { icon: "warn" | "cloud"; title: string; sub: string };

const initials = (n: string) =>
  n
    .split(" ")
    .map((p) => p[0])
    .join("")
    .replace(".", "")
    .slice(0, 2)
    .toUpperCase();

const linha = {
  grade: 12,
  myBest: { time: "3:38,5", sub: "ontem · 38.º" },
  recordSub: "Rui Machado · out.",
  lastRain: "Última chuva sábado · 3 dias",
  mud: 1,
  conditions: [
    { icon: "warn", title: "Árvore caída no setor 3", sub: "Ana R. · há 2 h · dá para passar pela esquerda" },
    { icon: "cloud", title: "Raízes húmidas no S3 de manhã", sub: "Previsão · seca até às 11h" },
  ] as Cond[],
  altitude: "572 → 362 m",
  steep: { sector: 2, grade: 21 },
  sectors: [
    { name: "S1 · Arranque", sub: "380 m", mine: "0:47,4", best: "0:44,9" },
    { name: "S2 · Pedreira", sub: "420 m", mine: "0:57,9", best: "0:52,6" },
    { name: "S3 · Raízes", sub: "510 m · o mais técnico", mine: "1:00,4", best: "0:55,0" },
    { name: "S4 · Salto final", sub: "390 m", mine: "0:52,1", best: "0:48,9" },
  ],
  boards: {
    geral: [
      { name: "Rui Machado", ini: "RM", time: "3:21,4", sub: "out. 2026", rank: "1" },
      { name: "Tiago Ferreira", ini: "TF", time: "3:24,9", sub: "set. 2026", rank: "2" },
      { name: "Inês Costa", ini: "IC", time: "3:27,0", sub: "nov. 2026", rank: "3" },
      { name: "Pedro Alves", ini: "PA", time: "3:29,8", sub: "ago. 2026", rank: "4" },
      "sep",
      { name: "Tu", ini: "DP", time: "3:38,5", sub: "subiste 6 lugares", rank: "38", me: true },
    ],
    amigos: [
      { name: "Tiago Ferreira", ini: "TF", time: "3:24,9", sub: "set. 2026", rank: "1" },
      { name: "Inês Costa", ini: "IC", time: "3:27,0", sub: "nov. 2026", rank: "2" },
      { name: "Tu", ini: "DP", time: "3:38,5", sub: "a 11,5 s da Inês", rank: "3", me: true },
      { name: "Marco Silva", ini: "MS", time: "3:41,2", sub: "dez. 2026", rank: "4" },
      { name: "Joana Rocha", ini: "JR", time: "3:52,7", sub: "out. 2026", rank: "5" },
    ],
    semana: [
      { name: "Inês Costa", ini: "IC", time: "3:27,0", sub: "ontem", rank: "1" },
      { name: "Tu", ini: "DP", time: "3:38,5", sub: "sábado", rank: "2", me: true },
      { name: "Marco Silva", ini: "MS", time: "3:41,2", sub: "sábado", rank: "3" },
      { name: "André Lopes", ini: "AL", time: "3:44,0", sub: "quarta", rank: "4" },
      { name: "Rita Mendes", ini: "RM", time: "3:49,6", sub: "segunda", rank: "5" },
    ],
  } as Record<LeaderScope, Board[]>,
  access: [
    { icon: "bike", title: "A pedalar pela estrada do Sameiro", sub: "4,2 km · +230 m · cerca de 25 min" },
    { icon: "van", title: "Shuttle ao fim de semana", sub: "Sáb. e dom. · sai do parque de baixo" },
    { icon: "parking", title: "Parque do Santuário", sub: "Gratuito · a 300 m da partida", directions: true },
  ] as AccessLine[],
};

/** Extras da página de uma pista. */
export function trackExtras(t: Track) {
  if (t.id === "linha-do-vale") return linha;
  const mine = rides.filter((r) => r.trackId === t.id && r.trackTime !== null);
  const best = mine.length ? Math.min(...mine.map((r) => r.trackTime as number)) : null;
  const bestRide = mine.find((r) => r.trackTime === best);
  const per = (t.lengthKm * 1000) / t.sectors.length;
  const board = (scope: LeaderScope): Board[] =>
    leaderboard(t, scope)
      .slice(0, 5)
      .map((r) => ({ name: r.me ? "Tu" : r.name, ini: r.me ? "DP" : initials(r.name), time: clock(r.time, true), sub: r.when, rank: String(r.pos), me: r.me }));
  const a = trackAccess[t.id];
  return {
    grade: Math.round((t.dropM / (t.lengthKm * 1000)) * 100),
    myBest: best !== null ? { time: clock(best, true), sub: bestRide?.when.split(" · ")[0].toLowerCase() ?? "" } : null,
    recordSub: t.record ? `${t.record.name} · out.` : "",
    lastRain: "Última chuva sábado · 3 dias",
    mud: t.reports.some((r) => r.fresh && r.kind === "mud") ? 4 : 2,
    conditions: t.reports
      .filter((r) => r.fresh && r.kind !== "ok")
      .map((r) => ({ icon: "warn" as const, title: `${r.kind === "mud" ? "Lama" : r.kind === "tree" ? "Árvore caída" : "Pedras soltas"} no setor ${r.sector + 1}`, sub: `${r.by} · ${r.ago} · ${r.text.toLowerCase().replace(/\.$/, "")}` })),
    altitude: "",
    steep: { sector: 1, grade: Math.round((t.dropM / (t.lengthKm * 1000)) * 170) },
    sectors: t.sectors.map((s, i) => ({
      name: `S${i + 1} · ${s.name}`,
      sub: `${Math.round(per / 10) * 10} m`,
      mine: bestRide ? clock(bestRide.sectorTimes[i] ?? 0, true) : "—",
      best: bestRide ? clock((bestRide.sectorBest[i] ?? 0) * 0.93, true) : "—",
    })),
    boards: { geral: board("geral"), amigos: board("amigos"), semana: board("semana") } as Record<LeaderScope, Board[]>,
    access: a
      ? ([
          { icon: "bike", title: a.kind === "empurrar" ? "A pé, com a bike pela mão" : a.kind === "estrada" ? "Pela estrada" : "A pedalar", sub: `${String(a.climbKm).replace(".", ",")} km · +${a.climbM} m` },
          { icon: "parking", title: a.parking, sub: "Gratuito", directions: true },
        ] as AccessLine[])
      : [],
  };
}
