import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { Platform } from "react-native";
import { densify, type Pt } from "../data/geo";
import { tracks } from "../data/demo";
import { altitudeAt, fromLatLon } from "../data/terrain";
import * as engine from "../../recording";
import type { Point } from "../../recording";

/**
 * Estado da gravação que alimenta o ecrã Gravar.
 * parado → contagem → a gravar ⇄ em pausa → guardada / erro.
 *
 * No telemóvel é a sério: usa o motor de GPS (recording.ts), que grava com o ecrã bloqueado
 * e guarda cada ponto na base de dados do telemóvel. Os números saem desses pontos.
 * No browser não há GPS: fica a simulação de sempre, marcada como demonstração.
 */
export type RecPhase = "idle" | "countdown" | "recording" | "paused";
export type RecMode = "descida" | "passeio";

/** Gravação real ligada? Só no telemóvel. */
export const REAL_GPS = Platform.OS !== "web";

/** Resumo de uma gravação terminada (o que o ecrã "Guardada" mostra). */
export type RideSummary = {
  rideId: number | null;
  real: boolean;
  seconds: number;
  movingSeconds: number;
  distanceM: number;
  dropM: number;
  maxSpeed: number;
  points: number;
};

type State = {
  phase: RecPhase;
  mode: RecMode;
  elapsed: number;
  moving: number;
  pausedFor: number;
  distanceM: number;
  speed: number;
  maxSpeed: number;
  startAlt: number;
  altitude: number;
  dropM: number;
  accuracy: number | null;
  trail: Pt[];
  tick: number;
  error: string | null;
  last: RideSummary | null;
};

const route = densify(tracks[0].points, 14);
const routeLen = 1700;

const initial: State = {
  phase: "idle",
  mode: "descida",
  elapsed: 0,
  moving: 0,
  pausedFor: 0,
  distanceM: 0,
  speed: 0,
  maxSpeed: 0,
  startAlt: altitudeAt(route[0][0], route[0][1]),
  altitude: altitudeAt(route[0][0], route[0][1]),
  dropM: 0,
  accuracy: null,
  trail: [route[0]],
  tick: 0,
  error: null,
  last: null,
};

/** Números calculados a partir dos pontos de GPS reais. */
type Measured = Pick<State, "distanceM" | "speed" | "maxSpeed" | "altitude" | "startAlt" | "dropM" | "accuracy" | "trail">;

type Action =
  | { type: "countdown" }
  | { type: "start" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "reset" }
  | { type: "finish"; summary: RideSummary }
  | { type: "mode"; mode: RecMode }
  | { type: "error"; message: string | null }
  | { type: "tick" }
  | { type: "measured"; m: Measured };

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "countdown":
      return { ...initial, mode: s.mode, phase: "countdown", trail: REAL_GPS ? [] : initial.trail };
    case "start":
      return { ...s, phase: "recording", error: null };
    case "pause":
      return { ...s, phase: "paused", speed: 0 };
    case "resume":
      return { ...s, phase: "recording", pausedFor: 0 };
    case "reset":
      return { ...initial, mode: s.mode, last: s.last };
    case "finish":
      return { ...initial, mode: s.mode, last: a.summary };
    case "mode":
      return { ...s, mode: a.mode };
    case "error":
      return { ...s, phase: a.message ? "idle" : s.phase, error: a.message };
    case "measured":
      return { ...s, ...a.m };
    case "tick": {
      if (s.phase === "paused") return { ...s, elapsed: s.elapsed + 1, pausedFor: s.pausedFor + 1 };
      if (s.phase !== "recording") return s;
      if (REAL_GPS) return { ...s, elapsed: s.elapsed + 1, moving: s.moving + 1 };
      // Simulação para o browser.
      const t = s.tick + 1;
      const wave = 34 + Math.sin(t / 4) * 12 + Math.sin(t / 1.7) * 5;
      const speed = Math.max(6, Math.min(62, s.tick < 4 ? 8 + t * 6 : wave));
      const distanceM = s.distanceM + speed / 3.6;
      const f = Math.min(0.999, distanceM / routeLen);
      const idx = Math.floor(f * (route.length - 1));
      const p = route[idx];
      const altitude = altitudeAt(p[0], p[1]);
      return {
        ...s,
        tick: t,
        elapsed: s.elapsed + 1,
        moving: s.moving + 1,
        speed,
        maxSpeed: Math.max(s.maxSpeed, speed),
        distanceM,
        altitude,
        dropM: Math.max(0, s.startAlt - altitude),
        trail: route.slice(0, idx + 1),
      };
    }
  }
}

/** Distância em metros entre dois pontos de GPS (fórmula de haversine). */
function meters(a: Point, b: Point) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Pontos com precisão pior do que isto não contam para distância nem velocidade. */
const MAX_ACCURACY_M = 25;

/**
 * Calcula os números da gravação a partir dos pontos guardados.
 * Ignora pontos imprecisos e saltos impossíveis (mais de 120 km/h entre dois pontos).
 * O desnível soma só as descidas maiores do que 2 m, para o ruído da altitude não inflacionar.
 */
export function measure(points: Point[]): Measured {
  const good = points.filter((p) => p.accuracy === null || p.accuracy <= MAX_ACCURACY_M);
  let distanceM = 0;
  let maxSpeed = 0;
  let dropM = 0;
  let ref: number | null = null;
  for (let i = 1; i < good.length; i++) {
    const d = meters(good[i - 1], good[i]);
    const dt = (good[i].timestamp - good[i - 1].timestamp) / 1000;
    const kmh = dt > 0 ? (d / dt) * 3.6 : 0;
    if (kmh > 120) continue;
    distanceM += d;
    const sp = good[i].speed !== null && good[i].speed! >= 0 ? good[i].speed! * 3.6 : kmh;
    maxSpeed = Math.max(maxSpeed, Math.min(sp, 120));
  }
  for (const p of good) {
    if (p.altitude === null) continue;
    if (ref === null) ref = p.altitude;
    else if (ref - p.altitude > 2) {
      dropM += ref - p.altitude;
      ref = p.altitude;
    } else if (p.altitude > ref) ref = p.altitude;
  }
  const last = points[points.length - 1];
  const firstAlt = good.find((p) => p.altitude !== null)?.altitude ?? 0;
  const lastSpeed = last?.speed !== null && last?.speed !== undefined && last.speed >= 0 ? last.speed * 3.6 : 0;
  return {
    distanceM,
    speed: lastSpeed,
    maxSpeed,
    startAlt: firstAlt,
    altitude: last?.altitude ?? firstAlt,
    dropM,
    accuracy: last?.accuracy ?? null,
    trail: good.map((p) => {
      const q = fromLatLon(p.latitude, p.longitude);
      return [q.x, q.y] as Pt;
    }),
  };
}

type Ctx = State & {
  dispatch: (a: Action) => void;
  /** Começa a gravar (no telemóvel pede as permissões e liga o GPS). */
  start: () => Promise<void>;
  /** Termina e guarda. Devolve o resumo. */
  finish: () => Promise<RideSummary>;
  real: boolean;
  /** Setor da pista detetada (só na simulação; a deteção real ainda não existe). */
  sector: number;
  detected: boolean;
  drop: number;
};

const RecordingContext = createContext<Ctx | null>(null);

export function RecordingProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const rideId = useRef<number | null>(null);
  const active = state.phase === "recording" || state.phase === "paused";

  // Se a app foi fechada a meio de uma gravação, retoma o ecrã a gravar.
  useEffect(() => {
    if (!REAL_GPS) return;
    const ride = engine.getActive();
    if (ride) {
      rideId.current = ride.id;
      dispatch({ type: "countdown" });
      dispatch({ type: "start" });
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      dispatch({ type: "tick" });
      if (REAL_GPS && rideId.current !== null) dispatch({ type: "measured", m: measure(engine.getPoints(rideId.current)) });
    }, 1000);
    return () => clearInterval(id);
  }, [active]);

  const value = useMemo<Ctx>(() => {
    const f = state.distanceM / routeLen;
    const start = async () => {
      dispatch({ type: "countdown" });
      if (REAL_GPS) {
        try {
          await engine.startRide();
          rideId.current = engine.getActive()?.id ?? null;
        } catch (e) {
          dispatch({ type: "error", message: e instanceof Error ? e.message : "Não foi possível ligar o GPS." });
          return;
        }
      }
      dispatch({ type: "start" });
    };
    const finish = async (): Promise<RideSummary> => {
      let summary: RideSummary = {
        rideId: null,
        real: REAL_GPS,
        seconds: state.elapsed,
        movingSeconds: state.moving,
        distanceM: state.distanceM,
        dropM: state.dropM,
        maxSpeed: state.maxSpeed,
        points: state.trail.length,
      };
      if (REAL_GPS && rideId.current !== null) {
        const id = rideId.current;
        await engine.stopRide();
        const pts = engine.getPoints(id);
        const m = measure(pts);
        const secs = pts.length > 1 ? Math.round((pts[pts.length - 1].timestamp - pts[0].timestamp) / 1000) : state.elapsed;
        summary = { ...summary, rideId: id, seconds: secs, movingSeconds: Math.max(0, secs - (state.elapsed - state.moving)), distanceM: m.distanceM, dropM: m.dropM, maxSpeed: m.maxSpeed, points: pts.length };
        rideId.current = null;
      }
      dispatch({ type: "finish", summary });
      return summary;
    };
    return {
      ...state,
      dispatch,
      start,
      finish,
      real: REAL_GPS,
      detected: !REAL_GPS && state.distanceM > 60,
      sector: Math.min(3, Math.floor(f * 4)),
      drop: state.dropM,
    };
  }, [state]);
  return <RecordingContext.Provider value={value}>{children}</RecordingContext.Provider>;
}

export function useRecording() {
  const ctx = useContext(RecordingContext);
  if (!ctx) throw new Error("useRecording fora do RecordingProvider");
  return ctx;
}
