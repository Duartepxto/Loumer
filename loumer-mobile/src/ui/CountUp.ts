import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Número que conta de 0 até ao valor, a abrandar no fim (ease-out).
 * Com "reduzir movimento" ligado mostra logo o valor final.
 */
export function useCountUp(target: number, { duration = 1100, delay = 350 }: { duration?: number; delay?: number } = {}) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!alive) return;
      if (reduce) return setValue(target);
      const t0 = Date.now();
      const step = () => {
        const k = Math.min(1, Math.max(0, (Date.now() - t0 - delay) / duration));
        setValue(target * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [target, duration, delay]);
  return value;
}
