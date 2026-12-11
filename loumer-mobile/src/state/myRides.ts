import { useSyncExternalStore } from "react";
import type { Pt } from "../data/geo";
import { db, getPoints } from "../../recording";
import { measure } from "./measure";
import type { RideSummary } from "./recording";
import type { MyRide } from "./myRidesShared";
import type { Run, Sample } from "./detect";
import { fromLatLon } from "../data/terrain";

/*
 * As tuas gravações, guardadas na base de dados do telemóvel (loumer.db).
 * O motor de GPS já guarda as gravações e os pontos; aqui junta-se o modo (descida ou passeio)
 * e os números calculados, para a lista abrir depressa.
 */
db.execSync(
  "CREATE TABLE IF NOT EXISTS ride_meta (rideId INTEGER PRIMARY KEY, mode TEXT NOT NULL, seconds REAL NOT NULL, moving REAL NOT NULL, distance REAL NOT NULL, drop_m REAL NOT NULL, max_speed REAL NOT NULL, points INTEGER NOT NULL)",
);

db.execSync(
  "CREATE TABLE IF NOT EXISTS ride_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, rideId INTEGER NOT NULL, trackId TEXT NOT NULL, started INTEGER NOT NULL, time REAL NOT NULL, sectors TEXT NOT NULL)",
);

function loadRuns(): Map<number, Run[]> {
  const out = new Map<number, Run[]>();
  const rows = db.getAllSync<{ rideId: number; trackId: string; started: number; time: number; sectors: string }>("SELECT rideId, trackId, started, time, sectors FROM ride_runs ORDER BY started");
  for (const r of rows) {
    const list = out.get(r.rideId) ?? [];
    const sectors: number[] = JSON.parse(r.sectors);
    // Sem setores = pista associada à mão.
    list.push({ trackId: r.trackId, started: r.started, time: r.time, sectors, manual: sectors.length === 0 });
    out.set(r.rideId, list);
  }
  return out;
}

type Row = { id: number; started: number; ended: number | null; mode: string | null; seconds: number | null; moving: number | null; distance: number | null; drop_m: number | null; max_speed: number | null; points: number | null };

function insertMeta(id: number, mode: string, seconds: number, moving: number, distance: number, drop: number, maxSpeed: number, points: number) {
  db.runSync(
    `INSERT INTO ride_meta (rideId,mode,seconds,moving,distance,drop_m,max_speed,points) VALUES (?,?,?,?,?,?,?,?)
    ON CONFLICT(rideId) DO UPDATE SET mode=excluded.mode, seconds=excluded.seconds, moving=excluded.moving, distance=excluded.distance, drop_m=excluded.drop_m, max_speed=excluded.max_speed, points=excluded.points`,
    id, mode, seconds, moving, distance, drop, maxSpeed, points,
  );
}

function load(): MyRide[] {
  const rows = db.getAllSync<Row>(
    `SELECT r.id, r.started, r.ended, m.mode, m.seconds, m.moving, m.distance, m.drop_m, m.max_speed, m.points
    FROM rides r LEFT JOIN ride_meta m ON m.rideId = r.id WHERE r.status = 'saved' ORDER BY r.started DESC`,
  );
  const runs = loadRuns();
  return rows.map((r) => {
    if (r.mode === null) {
      // Gravação antiga sem resumo: calcula a partir dos pontos e guarda.
      const pts = getPoints(r.id);
      const m = measure(pts);
      const secs = pts.length > 1 ? (pts[pts.length - 1].timestamp - pts[0].timestamp) / 1000 : 0;
      insertMeta(r.id, "descida", secs, secs, m.distanceM, m.dropM, m.maxSpeed, pts.length);
      return { id: r.id, started: r.started, mode: "descida", seconds: secs, movingSeconds: secs, distanceM: m.distanceM, dropM: m.dropM, maxSpeed: m.maxSpeed, points: pts.length, demo: false, runs: runs.get(r.id) ?? [] };
    }
    return { id: r.id, started: r.started, mode: r.mode === "passeio" ? "passeio" : "descida", seconds: r.seconds ?? 0, movingSeconds: r.moving ?? 0, distanceM: r.distance ?? 0, dropM: r.drop_m ?? 0, maxSpeed: r.max_speed ?? 0, points: r.points ?? 0, demo: false, runs: runs.get(r.id) ?? [] };
  });
}

let snap: MyRide[] | null = null;
const listeners = new Set<() => void>();
const notify = () => {
  snap = null;
  listeners.forEach((l) => l());
};

export function listRides(): MyRide[] {
  if (!snap) {
    try {
      snap = load();
    } catch {
      snap = [];
    }
  }
  return snap;
}

export function saveRide(s: RideSummary, mode: "descida" | "passeio", _trail: Pt[], _samples?: Sample[]): number | null {
  if (s.rideId === null) return null;
  const id = s.rideId;
  insertMeta(id, mode, s.seconds, s.movingSeconds, s.distanceM, s.dropM, s.maxSpeed, s.points);
  db.withTransactionSync(() => {
    db.runSync("DELETE FROM ride_runs WHERE rideId=?", id);
    for (const r of s.runs) db.runSync("INSERT INTO ride_runs (rideId,trackId,started,time,sectors) VALUES (?,?,?,?,?)", id, r.trackId, r.started, r.time, JSON.stringify(r.sectors));
  });
  notify();
  return id;
}

/** Junta uma pista a uma volta já guardada (associação feita por ti). */
export function addRun(rideId: number, run: Run) {
  db.runSync("INSERT INTO ride_runs (rideId,trackId,started,time,sectors) VALUES (?,?,?,?,?)", rideId, run.trackId, run.started, run.time, JSON.stringify(run.manual ? [] : run.sectors));
  notify();
}

/** Pontos da gravação com o instante e a altitude, para detetar pistas outra vez. */
export function rideSamples(id: number): Sample[] {
  return getPoints(id)
    .filter((p) => p.accuracy === null || p.accuracy <= 25)
    .map((p) => {
      const q = fromLatLon(p.latitude, p.longitude);
      return { x: q.x, y: q.y, t: p.timestamp, alt: p.altitude ?? undefined };
    });
}

/** Troca as descidas detetadas de uma volta (as associadas à mão ficam). */
export function setRuns(rideId: number, runs: Run[]) {
  db.withTransactionSync(() => {
    db.runSync("DELETE FROM ride_runs WHERE rideId=? AND sectors <> '[]'", rideId);
    for (const r of runs) db.runSync("INSERT INTO ride_runs (rideId,trackId,started,time,sectors) VALUES (?,?,?,?,?)", rideId, r.trackId, r.started, r.time, JSON.stringify(r.sectors));
  });
  notify();
}

/** Percurso da gravação, em coordenadas do mapa. */
export function rideTrail(id: number): Pt[] {
  return measure(getPoints(id)).trail;
}

/** Apaga a gravação e os pontos dela. Não tem volta. */
export function deleteRide(id: number) {
  db.withTransactionSync(() => {
    db.runSync("DELETE FROM points WHERE ride_id=?", id);
    db.runSync("DELETE FROM tracks WHERE rideId=?", id);
    db.runSync("DELETE FROM events WHERE ride_id=?", id);
    db.runSync("DELETE FROM ride_meta WHERE rideId=?", id);
    db.runSync("DELETE FROM ride_runs WHERE rideId=?", id);
    db.runSync("DELETE FROM rides WHERE id=?", id);
  });
  notify();
}

export function useMyRides(): MyRide[] {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), listRides, listRides);
}
