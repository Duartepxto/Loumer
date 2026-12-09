import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type TextStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { spring } from "../theme/motion";
import { color, type as typeScale, type TypeVariant } from "../theme/tokens";
import { Txt } from "./Txt";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

function Digit({ value, lineHeight, style }: { value: number; lineHeight: number; style: TextStyle }) {
  const y = useSharedValue(-value * lineHeight);
  useEffect(() => {
    y.value = withSpring(-value * lineHeight, spring.snappy);
  }, [value, lineHeight, y]);
  const column = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <View style={{ height: lineHeight, overflow: "hidden" }}>
      <Animated.View style={column}>
        {DIGITS.map((d) => (
          <Txt key={d} style={[style, { height: lineHeight }]} tabular>
            {d}
          </Txt>
        ))}
      </Animated.View>
    </View>
  );
}

/**
 * Número em que cada algarismo rola para o valor seguinte, como um conta-quilómetros.
 * Usado na velocidade em direto e nos valores do setup.
 */
export function RollingNumber({
  value,
  decimals = 0,
  variant = "display",
  tint = color.text,
  accessibilityLabel,
}: {
  value: number;
  decimals?: number;
  variant?: TypeVariant;
  tint?: string;
  accessibilityLabel?: string;
}) {
  const base = typeScale[variant];
  const lineHeight = base.lineHeight ?? 20;
  const style: TextStyle = { ...base, color: tint };
  const text = value.toFixed(decimals).replace(".", ",");
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? text}
    >
      {text.split("").map((ch, i) => {
        const key = `${text.length - i}`;
        return /\d/.test(ch) ? (
          <Digit key={key} value={Number(ch)} lineHeight={lineHeight} style={style} />
        ) : (
          <Txt key={key} style={style}>
            {ch}
          </Txt>
        );
      })}
    </View>
  );
}

/** Contagem de 0 até ao valor, ao entrar no ecrã. */
export function CountUp({
  to,
  decimals = 0,
  format,
  variant = "title2",
  duration = 900,
  delay = 0,
}: {
  to: number;
  decimals?: number;
  format?: (n: number) => string;
  variant?: TypeVariant;
  duration?: number;
  delay?: number;
}) {
  const [n, setN] = useState(0);
  const frame = useRef<number | null>(null);
  useEffect(() => {
    let start: number | null = null;
    const timer = setTimeout(() => {
      const step = (ts: number) => {
        if (start === null) start = ts;
        const t = Math.min(1, (ts - start) / duration);
        const eased = 1 - Math.pow(1 - t, 4);
        setN(to * eased);
        if (t < 1) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    }, delay);
    return () => {
      clearTimeout(timer);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [to, duration, delay]);
  const label = format ? format(to) : to.toFixed(decimals).replace(".", ",");
  return (
    <Txt variant={variant} tabular accessibilityLabel={label}>
      {format ? format(n) : n.toFixed(decimals).replace(".", ",")}
    </Txt>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end" },
});
