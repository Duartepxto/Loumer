import { useEffect, useRef, useState } from "react";
import Animated, { ZoomIn } from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { designEase } from "../theme/motion";
import { color } from "../theme/tokens";

/**
 * Descarga simulada: vai de 0 a 1 em `ms` milissegundos.
 * `start` arranca, `stop` volta a zero. Limpa-se ao sair do ecrã.
 */
export function useFakeDownload() {
  const [p, setP] = useState(0);
  const [st, setSt] = useState<"idle" | "busy" | "done">("idle");
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const start = (ms: number) => {
    const t0 = Date.now();
    setSt("busy");
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      setP(k);
      if (k < 1) raf.current = requestAnimationFrame(step);
      else setSt("done");
    };
    raf.current = requestAnimationFrame(step);
  };
  const stop = () => {
    cancelAnimationFrame(raf.current);
    setP(0);
    setSt("idle");
  };
  return { p, st, start, stop };
}

/** Anel de progresso; com `stop` mostra um quadrado no meio (toca para cancelar). */
export function ProgressRing({ p, size = 26, stroke = 3, stop }: { p: number; size?: number; stroke?: number; stop?: boolean }) {
  const r = size / 2 - stroke / 2 - (stop ? 1.5 : 0);
  const len = 2 * Math.PI * r;
  const c = size / 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={c} cy={c} r={r} fill="none" stroke={color.surface3} strokeWidth={stroke} />
      <Circle cx={c} cy={c} r={r} fill="none" stroke={color.accent} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} transform={`rotate(-90 ${c} ${c})`} />
      {stop && <Rect x={c - 5} y={c - 5} width={10} height={10} rx={2} fill={color.text} />}
    </Svg>
  );
}

/** Certo verde que salta quando acaba. */
export function DoneCheck({ size = 18 }: { size?: number }) {
  return (
    <Animated.View entering={ZoomIn.duration(300).easing(designEase)} accessibilityLabel="Descarregado">
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color.success} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M5 12.5l4.5 4.5L19 7.5" />
      </Svg>
    </Animated.View>
  );
}
