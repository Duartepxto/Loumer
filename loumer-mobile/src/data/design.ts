/**
 * Extras da página de uma pista (classificação, setores, acesso), calculados a partir
 * dos exemplos de demo.ts. Nada disto foi medido.
 */
import { clock, leaderboard, rides, runsOn, trackAccess, type LeaderScope, type Track } from "./demo";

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

/** Extras da página de uma pista. */
export function trackExtras(t: Track) {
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
    recordSub: t.record ? t.record.name : "",
    lastRain: "Estado de exemplo · ainda sem relatos",
    mud: 1,
    conditions: t.reports
      .filter((r) => r.fresh && r.kind !== "ok")
      .map((r) => ({ icon: "warn" as const, title: `${r.kind === "mud" ? "Lama" : r.kind === "tree" ? "Árvore caída" : "Pedras soltas"} no setor ${r.sector + 1}`, sub: `${r.by} · ${r.ago} · ${r.text.toLowerCase().replace(/\.$/, "")}` })),
    altitude: "",
    steep: { sector: 1, grade: Math.round((t.dropM / (t.lengthKm * 1000)) * 170) },
    sectors: t.sectors.map((s, i) => ({
      name: `S${i + 1} · ${s.name}`,
      sub: `${Math.round(per / 10) * 10} m`,
      mine: bestRide ? clock(bestRide.sectorTimes[i] ?? 0, true) : "—",
      best: bestRide ? clock(Math.min(...runsOn(t.id).map((r) => r.sectors[i] ?? Infinity)), true) : "—",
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
