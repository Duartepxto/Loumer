import { useEffect } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { color } from "../theme/tokens";
import type { Sky } from "./WeatherIcon";

/*
 * Céu de fundo da meteorologia, que mostra o tempo que está:
 * sol (brilho quente a pulsar), sol e nuvens, nublado (nuvens a passar devagar) e chuva (gotas a cair).
 * Desce até à cor de fundo da app, para o resto do ecrã ficar igual.
 */

const H = 620;
const rm = ReduceMotion.System;

/** Cor do céu no topo, por tempo. */
const top: Record<Sky, [string, string]> = {
  sun: ["#2E3A2A", "#1A2219"],
  part: ["#29373A", "#19231F"],
  cloud: ["#2A3032", "#1A201E"],
  rain: ["#1E282E", "#141C1C"],
};

function Sun({ w, dim }: { w: number; dim?: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin), reduceMotion: rm }), -1, true);
  }, [p]);
  const st = useAnimatedStyle(() => ({ opacity: (dim ? 0.55 : 0.85) + p.value * 0.15, transform: [{ scale: 1 + p.value * 0.06 }] }));
  const S = w * 1.3;
  return (
    <Animated.View style={[{ position: "absolute", left: w * 0.62 - S / 2, top: -S * 0.42, width: S, height: S }, st]}>
      <Svg width={S} height={S}>
        <Defs>
          <RadialGradient id="sun" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFE58A" stopOpacity="0.55" />
            <Stop offset="0.18" stopColor="#F2D13A" stopOpacity="0.28" />
            <Stop offset="0.5" stopColor="#E0A93A" stopOpacity="0.08" />
            <Stop offset="1" stopColor="#E0A93A" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={S / 2} cy={S / 2} rx={S / 2} ry={S / 2} fill="url(#sun)" />
      </Svg>
    </Animated.View>
  );
}

/** Uma nuvem macia (manchas desfocadas) que passa devagar de um lado para o outro. */
function Cloud({ x, y, size, shade, speed, delay }: { x: number; y: number; size: number; shade: string; speed: number; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withTiming(1, { duration: speed, easing: Easing.inOut(Easing.sin), reduceMotion: rm }), -1, true));
  }, [p, speed, delay]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: (p.value - 0.5) * size * 0.35 }] }));
  const w = size * 1.8;
  const h = size;
  const id = `c${Math.round(x)}${Math.round(y)}`;
  return (
    <Animated.View style={[{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h }, st]}>
      <Svg width={w} height={h}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={shade} stopOpacity="0.5" />
            <Stop offset="0.6" stopColor={shade} stopOpacity="0.18" />
            <Stop offset="1" stopColor={shade} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={w * 0.5} cy={h * 0.55} rx={w * 0.5} ry={h * 0.42} fill={`url(#${id})`} />
        <Ellipse cx={w * 0.38} cy={h * 0.42} rx={w * 0.26} ry={h * 0.36} fill={`url(#${id})`} />
        <Ellipse cx={w * 0.62} cy={h * 0.38} rx={w * 0.3} ry={h * 0.4} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Uma gota: um risco fino que cai e volta a começar lá em cima. */
function Drop({ x, len, speed, delay, op }: { x: number; len: number; speed: number; delay: number; op: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: speed, easing: Easing.linear, reduceMotion: rm }), withTiming(0, { duration: 0 })), -1));
  }, [p, speed, delay]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -len + p.value * (H * 0.75 + len) }, { rotate: "12deg" }], opacity: op * (1 - p.value * 0.7) }));
  return <Animated.View style={[{ position: "absolute", left: x, top: 0, width: 1.5, height: len, borderRadius: 1, backgroundColor: "#A9C4D6" }, st]} />;
}

// Posições fixas (sempre iguais em cada abertura), para não "saltarem" entre renders.
const drops = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { fx: r(1), len: 14 + r(2) * 18, speed: 650 + r(3) * 450, delay: r(4) * 1200, op: 0.25 + r(5) * 0.35 };
});

export function SkyBackdrop({ sky }: { sky: Sky }) {
  const { width: w } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={[styles.wrap, { height: H }]}>
      <Animated.View key={sky} entering={FadeIn.duration(700)} exiting={FadeOut.duration(500)} style={StyleSheet.absoluteFill}>
        <LinearGradient colors={[top[sky][0], top[sky][1], color.bg]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
        {(sky === "sun" || sky === "part") && <Sun w={w} dim={sky === "part"} />}
        {sky === "part" && (
          <>
            <Cloud x={w * 0.25} y={120} size={150} shade="#C9D3D6" speed={14000} delay={0} />
            <Cloud x={w * 0.85} y={220} size={120} shade="#B7C2C6" speed={11000} delay={800} />
          </>
        )}
        {(sky === "cloud" || sky === "rain") && (
          <>
            <Cloud x={w * 0.15} y={70} size={190} shade={sky === "rain" ? "#76858C" : "#9AA6AA"} speed={16000} delay={0} />
            <Cloud x={w * 0.7} y={50} size={210} shade={sky === "rain" ? "#6A7980" : "#8E9A9F"} speed={19000} delay={600} />
            <Cloud x={w * 0.45} y={190} size={170} shade={sky === "rain" ? "#5E6C73" : "#7F8B90"} speed={13000} delay={1200} />
            <Cloud x={w * 0.95} y={260} size={140} shade="#6F7B80" speed={15000} delay={300} />
          </>
        )}
        {sky === "rain" && drops.map((d, i) => <Drop key={i} x={d.fx * w} len={d.len} speed={d.speed} delay={d.delay} op={d.op} />)}
        {/* Desce sempre até ao fundo da app. */}
        <LinearGradient colors={["rgba(11,15,12,0)", color.bg]} locations={[0.55, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, top: 0, overflow: "hidden" },
});
