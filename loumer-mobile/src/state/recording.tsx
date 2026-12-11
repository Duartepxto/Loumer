import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { Platform } from "react-native";
import { densify, type Pt } from "../data/geo";
import { tracks } from "../data/demo";
import { altitudeAt } from "../data/terrain";
import { measure } from "./measure";
import { listRides, saveRide } from "./myRides";
import { detectRuns, type Run, type Sample } from "./detect";
import { refreshRecords } from "./userTracks";
import { bestOf } from "./myRidesShared";
import { fromLatLon } from "../data/terrain";
import * as engine from "../../recording";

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
  /** Pistas encontradas, com o teu melhor de antes (para comparar). */
  runs: Run[];
  bests: { best: number | null; sectors: number[] | null }[];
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
type Measured = ReturnType<typeof measure>;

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
        runs: [],
        bests: [],
      };
      // Pontos para a deteção de pistas, em coordenadas do mapa com o instante de cada um.
      let samples: Sample[] = [];
      if (!REAL_GPS && state.trail.length > 1) {
        // Simulação: os pontos do percurso espalhados pelo tempo que passou.
        const start = Date.now() - state.elapsed * 1000;
        const step = (state.moving * 1000) / (state.trail.length - 1);
        samples = state.trail.map(([x, y], i) => ({ x, y, t: start + i * step }));
      }
      if (REAL_GPS && rideId.current !== null) {
        const id = rideId.current;
        await engine.stopRide();
        const pts = engine.getPoints(id);
        const m = measure(pts);
        const secs = pts.length > 1 ? Math.round((pts[pts.length - 1].timestamp - pts[0].timestamp) / 1000) : state.elapsed;
        samples = pts
          .filter((p) => p.accuracy === null || p.accuracy <= 25)
          .map((p) => {
            const q = fromLatLon(p.latitude, p.longitude);
            return { x: q.x, y: q.y, t: p.timestamp, alt: p.altitude ?? undefined };
          });
        summary = { ...summary, rideId: id, seconds: secs, movingSeconds: Math.max(0, secs - (state.elapsed - state.moving)), distanceM: m.distanceM, dropM: m.dropM, maxSpeed: m.maxSpeed, points: pts.length };
        rideId.current = null;
      }
      if (state.mode === "descida") {
        const all = listRides();
        summary.runs = detectRuns(samples, tracks);
        summary.bests = summary.runs.map((r) => bestOf(all, r.trackId));
      }
      // Guarda a gravação na lista (no telemóvel: base de dados; no browser: memória, como Demo).
      if (summary.points >= 2) summary.rideId = saveRide(summary, state.mode, state.trail, samples) ?? summary.rideId;
      refreshRecords();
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
