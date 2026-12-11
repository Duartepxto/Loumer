import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import { smoothPath, type Pt } from "../data/geo";
import { haptic } from "../theme/haptics";
import { color, radius } from "../theme/tokens";
import { DrawPath } from "./Trace";
import { Txt } from "./Txt";

/**
 * Gráfico de área. Arrasta o dedo para ler o valor em cada ponto do percurso.
 */
export function AreaChart({
  values,
  width,
  height = 150,
  tint = color.accent,
  format,
  axisLabel,
  markers,
}: {
  values: number[];
  width: number;
  height?: number;
  tint?: string;
  format: (v: number) => string;
  axisLabel?: (fraction: number) => string;
  /** Frações (0–1) onde mostrar divisões, por exemplo setores. */
  markers?: number[];
}) {
  const padTop = 30;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts: Pt[] = useMemo(
    () =>
      values.map((v, i) => [
        (i / (values.length - 1)) * width,
        padTop + (1 - (v - min) / span) * (height - padTop - 6),
      ]),
    [values, width, height, min, span],
  );
  const line = useMemo(() => smoothPath(pts, 0.4), [pts]);
  const area = `${line} L${width} ${height} L0 ${height} Z`;
  const gradId = useMemo(() => `g${Math.random().toString(36).slice(2, 8)}`, []);

  const [index, setIndex] = useState<number | null>(null);
  const x = useSharedValue(0);
  const shown = useSharedValue(0);

  const pick = (px: number) => {
    const i = Math.max(0, Math.min(values.length - 1, Math.round((px / width) * (values.length - 1))));
    setIndex((prev) => {
      if (prev !== i && i % 4 === 0) haptic.select();
      return i;
    });
  };

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => {
      x.value = e.x;
      shown.value = withTiming(1, { duration: 120 });
      runOnJS(pick)(e.x);
    })
    .onChange((e) => {
      x.value = Math.max(0, Math.min(width, e.x));
      runOnJS(pick)(x.value);
    })
    .onFinalize(() => {
      shown.value = withTiming(0, { duration: 220 });
      runOnJS(setIndex)(null);
    });

  const cursor = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateX: x.value }],
  }));

  const active = index !== null ? pts[index] : null;
  const bubbleLeft = active ? Math.max(0, Math.min(width - 96, active[0] - 48)) : 0;

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width, height }} accessible accessibilityLabel={`Gráfico. Mínimo ${format(min)}, máximo ${format(max)}.`}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={tint} stopOpacity={0.32} />
              <Stop offset="1" stopColor={tint} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {markers?.map((m) => (
            <Line key={m} x1={m * width} x2={m * width} y1={padTop - 8} y2={height} stroke={color.hairlineStrong} strokeDasharray="3 4" />
          ))}
          <Path d={area} fill={`url(#${gradId})`} />
          <DrawPath points={pts} tint={tint} width={2.4} ms={900} />
          {active && (
            <>
              <Circle cx={active[0]} cy={active[1]} r={9} fill={tint} opacity={0.25} />
              <Circle cx={active[0]} cy={active[1]} r={4.5} fill={tint} stroke={color.bg} strokeWidth={2} />
            </>
          )}
        </Svg>
        <Animated.View pointerEvents="none" style={[styles.cursor, { height: height - padTop + 8, top: padTop - 8 }, cursor]} />
        {active && index !== null && (
          <Animated.View entering={FadeIn.duration(100)} pointerEvents="none" style={[styles.bubble, { left: bubbleLeft }]}>
            <Txt variant="footnote" tabular style={{ fontWeight: "700" }}>
              {format(values[index])}
            </Txt>
            {axisLabel && (
              <Txt variant="caption" tone="text2" tabular>
                {axisLabel(index / (values.length - 1))}
              </Txt>
            )}
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
}

/** Barras verticais que crescem em cascata (resumo semanal). */
export function Bars({ values, labels, height = 64, highlight }: { values: number[]; labels: string[]; height?: number; highlight?: number }) {
  const max = Math.max(1, ...values);
  return (
    <View style={styles.bars}>
      {values.map((v, i) => (
        <View key={i} style={styles.barCol}>
          <View style={{ height, justifyContent: "flex-end", alignSelf: "stretch" }}>
            <BarFill fraction={v / max} delay={i * 55} height={height} on={i === highlight} empty={v === 0} />
          </View>
          <Txt variant="caption" tone={i === highlight ? "text" : "text3"}>
            {labels[i]}
          </Txt>
        </View>
      ))}
    </View>
  );
}

function BarFill({ fraction, delay, height, on, empty }: { fraction: number; delay: number; height: number; on: boolean; empty: boolean }) {
  const h = useSharedValue(0);
  useEffect(() => {
    const t = setTimeout(() => {
      h.value = withTiming(empty ? 4 : Math.max(6, fraction * height), { duration: 600 });
    }, delay + 150);
    return () => clearTimeout(t);
  }, [fraction, height, delay, empty, h]);
  const style = useAnimatedStyle(() => ({ height: h.value }));
  return (
    <Animated.View
      style={[
        { width: "100%", borderRadius: 5, backgroundColor: empty ? color.surface2 : on ? color.accent : color.surface3 },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  cursor: { position: "absolute", left: 0, width: 1.5, backgroundColor: color.text, opacity: 0.6 },
  bubble: {
    position: "absolute",
    top: 0,
    width: 96,
    alignItems: "center",
    paddingVertical: 3,
    borderRadius: radius.sm,
    backgroundColor: color.surface3,
  },
  bars: { flexDirection: "row", gap: 8, alignItems: "flex-end" },
  barCol: { flex: 1, alignItems: "center", gap: 6 },
});
