import { useEffect, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { designEase } from "../theme/motion";
import { color } from "../theme/tokens";

/**
 * Pequenos efeitos de luz do design: o estúdio acende a piscar,
 * uma faixa de luz passa devagar e a foto aproxima-se muito devagar.
 * Todos respeitam "reduzir movimento".
 */

/** A luz do estúdio acende: pisca uma vez no início. */
export function Flick({ children, delay = 100, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const o = useSharedValue(1);
  useEffect(() => {
    o.value = withDelay(
      delay,
      withSequence(withTiming(0.3, { duration: 90 }), withTiming(1, { duration: 120 }), withTiming(0.6, { duration: 60 }), withTiming(1, { duration: 300, reduceMotion: ReduceMotion.System })),
    );
  }, [o, delay]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

/** Aproximação lenta (Ken Burns), para a foto parecer viva. */
export function KenBurns({ children, delay = 2200, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.value = withDelay(delay, withRepeat(withTiming(1, { duration: 14000, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }), -1, true));
  }, [k, delay]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: 1 + k.value * 0.045 }, { translateX: -k.value * 4 }] }));
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

/** Faixa de luz que atravessa a imagem de vez em quando. */
export function Sweep({ width, delay = 1600 }: { width: number; delay?: number }) {
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withDelay(delay, withRepeat(withTiming(1, { duration: 5500, easing: Easing.bezier(0.4, 0, 0.2, 1), reduceMotion: ReduceMotion.System }), -1, false));
  }, [x, delay]);
  const w = width * 0.34;
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: -1.2 * w + x.value * (width + 2.4 * w) }, { skewX: "-18deg" }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, bottom: 0, left: 0, width: w }, st]}>
      <LinearGradient colors={["rgba(238,240,232,0)", "rgba(238,240,232,0.10)", "rgba(238,240,232,0)"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

/** Linha amarela que sobe e desce (a recortar a foto). */
export function ScanLine({ height }: { height: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.bezier(0.4, 0, 0.6, 1) }), -1, true);
  }, [y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value * height }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, height: 2, backgroundColor: color.accent }, st]} />;
}

/** Anel que cresce e desaparece por trás de uma medalha. */
export function Ring({ children, delay = 500, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 1100, easing: designEase }));
  }, [p, delay]);
  const st = useAnimatedStyle(() => ({ opacity: 0.8 * (1 - p.value), transform: [{ scale: 0.7 + p.value * 1.2 }] }));
  return <Animated.View pointerEvents="none" style={[style, st]}>{children}</Animated.View>;
}

/** Barra que cresce da esquerda até `pct`. */
export function GrowBar({ pct, tint = color.accent, h = 4, delay = 600, ms = 800 }: { pct: number; tint?: string; h?: number; delay?: number; ms?: number }) {
  const g = useSharedValue(0);
  useEffect(() => {
    g.value = withDelay(delay, withTiming(1, { duration: ms, easing: designEase }));
  }, [g, delay, ms]);
  const st = useAnimatedStyle(() => ({ width: `${pct * g.value}%` }));
  return (
    <View style={{ height: h, borderRadius: h / 2, backgroundColor: color.hairline, overflow: "hidden" }}>
      <Animated.View style={[{ height: h, borderRadius: h / 2, backgroundColor: tint }, st]} />
    </View>
  );
}
