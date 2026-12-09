import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { densify, type Pt } from "../data/geo";
import { tracks } from "../data/demo";
import { altitudeAt } from "../data/terrain";

/**
 * Estado da gravação simulada que alimenta o design.
 * Os estados seguem o modelo pedido no documento de stack:
 * parado → contagem → a gravar ⇄ em pausa → a guardar → guardada / erro.
 * Os valores são gerados, não medidos.
 */
export type RecPhase = "idle" | "countdown" | "recording" | "paused";
export type RecMode = "descida" | "passeio";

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
  trail: Pt[];
  tick: number;
};

const route = densify(tracks[0].points, 14);
const routeLen = 2100;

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
  trail: [route[0]],
  tick: 0,
};

type Action =
  | { type: "countdown" }
  | { type: "start" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "reset" }
  | { type: "mode"; mode: RecMode }
  | { type: "tick" };

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "countdown":
      return { ...initial, mode: s.mode, phase: "countdown" };
    case "start":
      return { ...s, phase: "recording" };
    case "pause":
      return { ...s, phase: "paused", speed: 0 };
    case "resume":
      return { ...s, phase: "recording", pausedFor: 0 };
    case "reset":
      return { ...initial, mode: s.mode };
    case "mode":
      return { ...s, mode: a.mode };
    case "tick": {
      if (s.phase === "paused") return { ...s, elapsed: s.elapsed + 1, pausedFor: s.pausedFor + 1 };
      if (s.phase !== "recording") return s;
      const t = s.tick + 1;
      const wave = 34 + Math.sin(t / 4) * 12 + Math.sin(t / 1.7) * 5;
      const speed = Math.max(6, Math.min(62, s.tick < 4 ? 8 + t * 6 : wave));
      const distanceM = s.distanceM + (speed / 3.6);
      const f = Math.min(0.999, distanceM / routeLen);
      const idx = Math.floor(f * (route.length - 1));
      const p = route[idx];
      return {
        ...s,
        tick: t,
        elapsed: s.elapsed + 1,
        moving: s.moving + 1,
        speed,
        maxSpeed: Math.max(s.maxSpeed, speed),
        distanceM,
        altitude: altitudeAt(p[0], p[1]),
        trail: route.slice(0, idx + 1),
      };
    }
  }
}

type Ctx = State & {
  dispatch: (a: Action) => void;
  /** Setor da pista detetada em que o rider está (simulado). */
  sector: number;
  detected: boolean;
  drop: number;
};

const RecordingContext = createContext<Ctx | null>(null);

export function RecordingProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const active = state.phase === "recording" || state.phase === "paused";
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => dispatch({ type: "tick" }), 1000);
    return () => clearInterval(id);
  }, [active]);
  const value = useMemo<Ctx>(() => {
    const f = state.distanceM / routeLen;
    return {
      ...state,
      dispatch,
      detected: state.distanceM > 60,
      sector: Math.min(3, Math.floor(f * 4)),
      drop: Math.max(0, state.startAlt - state.altitude),
    };
  }, [state]);
  return <RecordingContext.Provider value={value}>{children}</RecordingContext.Provider>;
}

export function useRecording() {
  const ctx = useContext(RecordingContext);
  if (!ctx) throw new Error("useRecording fora do RecordingProvider");
  return ctx;
}
