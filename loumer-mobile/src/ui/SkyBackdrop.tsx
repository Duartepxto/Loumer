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
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { color } from "../theme/tokens";
import type { Sky } from "./WeatherIcon";

/*
 * Céu de fundo da meteorologia. Mostra o tempo que está e a hora do dia:
 * - noite: azul muito escuro, estrelas a cintilar e a lua com a fase verdadeira desse dia;
 * - nascer e pôr do sol: o sol baixo no horizonte, com o brilho quente laranja e rosa por baixo;
 * - dia: o sol percorre um arco (baixo de manhã, alto ao meio-dia, baixo ao fim da tarde).
 * As nuvens são várias manchas macias com o topo mais claro e a base mais escura, em camadas
 * que passam a velocidades diferentes. A chuva tem duas camadas (perto e longe) e um véu de névoa.
 * Desce sempre até à cor de fundo da app, para o resto do ecrã ficar igual.
 */

export type Phase = "night" | "dawn" | "day" | "dusk";

const H = 620;
const rm = ReduceMotion.System;
/** Altura do "horizonte" no ecrã, onde o sol nasce e se põe. */
const HORIZON = 250;
/** Minutos à volta do nascer e do pôr do sol em que o céu fica com cores quentes. */
const GOLDEN = 40;

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/**
 * Fase do céu agora, a partir das horas do nascer e do pôr do sol ("08:03", "17:07").
 * `sun` vai de 0 (nascer) a 1 (pôr): diz onde está o sol no arco.
 */
export function skyPhase(sunrise: string, sunset: string, now = new Date()): { phase: Phase; sun: number } {
  const t = now.getHours() * 60 + now.getMinutes();
  const a = toMin(sunrise);
  const b = toMin(sunset);
  const sun = Math.max(0, Math.min(1, (t - a) / (b - a)));
  if (Math.abs(t - a) <= GOLDEN) return { phase: "dawn", sun };
  if (Math.abs(t - b) <= GOLDEN) return { phase: "dusk", sun };
  if (t > a && t < b) return { phase: "day", sun };
  return { phase: "night", sun };
}

/** Fase da lua de 0 a 1 (0 lua nova, 0,5 lua cheia), a partir de uma lua nova conhecida. */
export function moonPhase(date = new Date()) {
  const known = Date.UTC(2000, 0, 6, 18, 14);
  const synodic = 29.530588853 * 86400000;
  return ((((date.getTime() - known) % synodic) + synodic) % synodic) / synodic;
}

/** Cores do céu (topo, meio) por fase e tempo. */
const skyColors: Record<Phase, Record<Sky, [string, string]>> = {
  day: { sun: ["#34638C", "#1E3A54"], part: ["#32526B", "#1D3140"], cloud: ["#363E43", "#20272A"], rain: ["#253136", "#162024"] },
  dawn: { sun: ["#24345A", "#5A4058"], part: ["#26344F", "#4C3C4C"], cloud: ["#2C3036", "#3A3436"], rain: ["#1E262C", "#262A2C"] },
  dusk: { sun: ["#1E2B50", "#5E3E52"], part: ["#222D48", "#4E3A48"], cloud: ["#2A2E34", "#3A3234"], rain: ["#1C242A", "#24282A"] },
  night: { sun: ["#0A1328", "#0D1A2A"], part: ["#0C1426", "#101A26"], cloud: ["#121820", "#10161A"], rain: ["#0E1418", "#0C1214"] },
};

/** Cor das nuvens: [topo iluminado, base], por fase. */
const cloudTint: Record<Phase, { light: [string, string]; dark: [string, string] }> = {
  day: { light: ["#E4EAEE", "#9AA7AE"], dark: ["#A3AEB4", "#55626A"] },
  dawn: { light: ["#F2C9B4", "#7A6A78"], dark: ["#B7A0A2", "#4A4652"] },
  dusk: { light: ["#F4BFA0", "#76627A"], dark: ["#B0989C", "#463F4E"] },
  night: { light: ["#5A6878", "#232C38"], dark: ["#3C4652", "#1A2028"] },
};

/* ---------- Sol ---------- */

/**
 * Sol como numa fotografia: ponto de luz quase branco, halo largo e quente e reflexos de lente ténues.
 * Perto do horizonte fica maior, mais laranja e sem reflexos. Respira muito devagar.
 */
function Sun({ w, x, y, low, dim }: { w: number; x: number; y: number; low: boolean; dim: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.sin), reduceMotion: rm }), -1, true);
  }, [p]);
  const halo = useAnimatedStyle(() => ({ opacity: (dim ? 0.55 : 0.95) - p.value * 0.06 }));
  const S = w * (low ? 2 : 1.6);
  const core = low ? ["#FFF1D6", "#FFC27A", "#F2935A", "#C86A5A"] : ["#FFF8E6", "#FFE9B8", "#E9C98A", "#C9B58A"];
  const flares = [
    { t: 0.42, r: 26, o: 0.07 },
    { t: 0.6, r: 12, o: 0.1 },
    { t: 0.85, r: 44, o: 0.04 },
  ];
  return (
    <>
      <Animated.View style={[{ position: "absolute", left: x - S / 2, top: y - S / 2, width: S, height: S }, halo]}>
        <Svg width={S} height={S}>
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
              <Stop offset={low ? "0.03" : "0.025"} stopColor={core[0]} stopOpacity="0.88" />
              <Stop offset={low ? "0.09" : "0.07"} stopColor={core[1]} stopOpacity={low ? "0.45" : "0.35"} />
              <Stop offset="0.24" stopColor={core[2]} stopOpacity={low ? "0.2" : "0.12"} />
              <Stop offset="0.5" stopColor={core[3]} stopOpacity={low ? "0.07" : "0.04"} />
              <Stop offset="1" stopColor={core[3]} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx={S / 2} cy={S / 2} rx={S / 2} ry={S / 2} fill="url(#halo)" />
        </Svg>
      </Animated.View>
      {!dim && !low && (
        <Svg width={w} height={H} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="flare" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#D8E6FF" stopOpacity="1" />
              <Stop offset="0.7" stopColor="#D8E6FF" stopOpacity="0.5" />
              <Stop offset="1" stopColor="#D8E6FF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          {flares.map((f, i) => (
            <Ellipse key={i} cx={x + (w * 0.5 - x) * 2 * f.t} cy={y + (H * 0.55 - y) * f.t} rx={f.r} ry={f.r} fill="url(#flare)" opacity={f.o} />
          ))}
        </Svg>
      )}
    </>
  );
}

/** Brilho quente no horizonte, ao nascer e ao pôr do sol (mais forte do lado do sol). */
function Glow({ w, x, strength }: { w: number; x: number; strength: number }) {
  const R = w * 1.3;
  return (
    <Svg width={w} height={H} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFB070" stopOpacity={0.55 * strength} />
          <Stop offset="0.35" stopColor="#E87F62" stopOpacity={0.3 * strength} />
          <Stop offset="0.7" stopColor="#9A5A78" stopOpacity={0.12 * strength} />
          <Stop offset="1" stopColor="#6A4A7A" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={x} cy={HORIZON + 20} rx={R} ry={R * 0.42} fill="url(#glow)" />
    </Svg>
  );
}

/* ---------- Noite ---------- */

const stars = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 91.7 + n * 47.3) * 24634.6345) % 1 + 1) % 1;
  return { fx: r(1), y: 10 + r(2) * 300, size: r(3) < 0.85 ? 1 + r(4) * 0.8 : 2 + r(4), op: 0.35 + r(5) * 0.55, ms: 1800 + r(6) * 3200, delay: r(7) * 3000 };
});

function Star({ x, y, size, op, ms, delay }: { x: number; y: number; size: number; op: number; ms: number; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin), reduceMotion: rm }), -1, true));
  }, [p, ms, delay]);
  const st = useAnimatedStyle(() => ({ opacity: op * (0.45 + p.value * 0.55) }));
  return <Animated.View style={[{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: size, backgroundColor: "#EAF0FF" }, st]} />;
}

/**
 * Lua com a fase do dia: disco claro com crateras ténues, a parte na sombra pintada com a cor do céu
 * (com um pouco de "luz da Terra") e um halo frio à volta.
 */
function Moon({ x, y, phase, sky, veiled }: { x: number; y: number; phase: number; sky: string; veiled: boolean }) {
  const r = 15;
  const lit = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  const waxing = phase < 0.5;
  const d = 2 * r * lit * (waxing ? -1 : 1);
  const S = 220;
  return (
    <View style={{ position: "absolute", left: x - S / 2, top: y - S / 2, width: S, height: S, opacity: veiled ? 0.55 : 1 }}>
      <Svg width={S} height={S}>
        <Defs>
          <RadialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#DCE6FF" stopOpacity={0.35 * Math.max(0.25, lit)} />
            <Stop offset="0.25" stopColor="#B8C8E8" stopOpacity={0.12 * Math.max(0.25, lit)} />
            <Stop offset="1" stopColor="#B8C8E8" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={S / 2} cy={S / 2} r={S / 2} fill="url(#moonHalo)" />
        <Circle cx={S / 2} cy={S / 2} r={r} fill="#E9ECEF" />
        <Circle cx={S / 2 - 5} cy={S / 2 - 4} r={3.2} fill="#C9CED4" opacity={0.6} />
        <Circle cx={S / 2 + 4} cy={S / 2 + 5} r={4.2} fill="#CDD2D8" opacity={0.5} />
        <Circle cx={S / 2 + 6} cy={S / 2 - 6} r={2} fill="#C4C9D0" opacity={0.6} />
        <Circle cx={S / 2 + d} cy={S / 2} r={r + 0.6} fill={sky} opacity={0.93} />
      </Svg>
    </View>
  );
}

/* ---------- Nuvens ---------- */

/**
 * Uma nuvem com volume: várias manchas macias sobrepostas, a de cima mais clara (luz) e a de baixo
 * mais escura (sombra). Passa devagar para o lado e volta.
 */
function Cloud({ x, y, size, light, dark, speed, delay, op = 1, seed }: { x: number; y: number; size: number; light: string; dark: string; speed: number; delay: number; op?: number; seed: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withTiming(1, { duration: speed, easing: Easing.inOut(Easing.sin), reduceMotion: rm }), -1, true));
  }, [p, speed, delay]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: (p.value - 0.5) * size * 0.6 }] }));
  const w = size * 2.2;
  const h = size * 1.1;
  const id = `c${seed}`;
  const r = (n: number) => ((Math.sin(seed * 33.1 + n * 17.7) * 9631.17) % 1 + 1) % 1;
  // Bolhas do topo (luz) e corpo de baixo (sombra).
  const puffs = Array.from({ length: 6 }, (_, i) => ({
    cx: w * (0.18 + i * 0.13 + (r(i) - 0.5) * 0.06),
    cy: h * (0.42 - Math.sin((i / 5) * Math.PI) * 0.14 + (r(i + 9) - 0.5) * 0.06),
    rx: w * (0.12 + r(i + 3) * 0.08),
    ry: h * (0.2 + r(i + 5) * 0.12),
  }));
  return (
    <Animated.View style={[{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, opacity: op }, st]}>
      <Svg width={w} height={h}>
        <Defs>
          <RadialGradient id={`${id}d`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={dark} stopOpacity="0.62" />
            <Stop offset="0.65" stopColor={dark} stopOpacity="0.24" />
            <Stop offset="1" stopColor={dark} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`${id}l`} cx="50%" cy="40%" r="50%">
            <Stop offset="0" stopColor={light} stopOpacity="0.55" />
            <Stop offset="0.6" stopColor={light} stopOpacity="0.18" />
            <Stop offset="1" stopColor={light} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={w * 0.5} cy={h * 0.62} rx={w * 0.48} ry={h * 0.3} fill={`url(#${id}d)`} />
        {puffs.map((q, i) => (
          <Ellipse key={i} cx={q.cx} cy={q.cy} rx={q.rx} ry={q.ry} fill={`url(#${id}l)`} />
        ))}
      </Svg>
    </Animated.View>
  );
}

/* ---------- Chuva ---------- */

function Drop({ x, len, speed, delay, op, thick, tint }: { x: number; len: number; speed: number; delay: number; op: number; thick: number; tint: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: speed, easing: Easing.linear, reduceMotion: rm }), withTiming(0, { duration: 0 })), -1));
  }, [p, speed, delay]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -len + p.value * (H * 0.8 + len) }, { rotate: "12deg" }], opacity: op * (1 - p.value * 0.6) }));
  return <Animated.View style={[{ position: "absolute", left: x, top: 0, width: thick, height: len, borderRadius: 1, backgroundColor: tint }, st]} />;
}

// Posições fixas (sempre iguais em cada abertura), para não "saltarem" entre renders.
const rnd = (i: number, n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
const nearDrops = Array.from({ length: 34 }, (_, i) => ({ fx: rnd(i, 1), len: 22 + rnd(i, 2) * 20, speed: 520 + rnd(i, 3) * 300, delay: rnd(i, 4) * 1200, op: 0.3 + rnd(i, 5) * 0.3 }));
const farDrops = Array.from({ length: 60 }, (_, i) => ({ fx: rnd(i + 100, 1), len: 10 + rnd(i + 100, 2) * 10, speed: 900 + rnd(i + 100, 3) * 500, delay: rnd(i + 100, 4) * 1500, op: 0.15 + rnd(i + 100, 5) * 0.2 }));

/* ---------- Céu ---------- */

export function SkyBackdrop({ sky, phase = "day", sun = 0.5 }: { sky: Sky; phase?: Phase; sun?: number }) {
  const { width: w } = useWindowDimensions();
  const [c0, c1] = skyColors[phase][sky];
  const tint = cloudTint[phase];
  const night = phase === "night";
  const golden = phase === "dawn" || phase === "dusk";
  // Sol: no arco durante o dia; ao nascer e pôr, baixo no horizonte (nasce à esquerda, põe-se à direita).
  const sunX = golden ? (phase === "dawn" ? w * 0.12 : w * 0.88) : w * (0.15 + sun * 0.7);
  const sunY = golden ? HORIZON - 10 : 40 + (1 - Math.sin(Math.PI * sun)) * (HORIZON - 80);
  const clearish = sky === "sun" || sky === "part";
  const L = sky === "rain" || sky === "cloud" ? tint.dark : tint.light;
  const dropTint = night ? "#7F94A6" : "#A9C4D6";
  return (
    <View pointerEvents="none" style={[styles.wrap, { height: H }]}>
      <Animated.View key={`${sky}-${phase}`} entering={FadeIn.duration(800)} exiting={FadeOut.duration(500)} style={StyleSheet.absoluteFill}>
        <LinearGradient colors={[c0, c1, color.bg]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />

        {night && sky !== "rain" && stars.map((s, i) => (sky === "cloud" && i % 3 !== 0 ? null : <Star key={i} x={s.fx * w} y={s.y} size={s.size} op={sky === "cloud" ? s.op * 0.4 : s.op} ms={s.ms} delay={s.delay} />))}
        {night && sky !== "rain" && <Moon x={w * 0.74} y={92} phase={moonPhase()} sky={c0} veiled={sky !== "sun"} />}

        {golden && <Glow w={w} x={sunX} strength={sky === "sun" ? 1 : sky === "part" ? 0.75 : 0.35} />}
        {!night && clearish && <Sun w={w} x={sunX} y={sunY} low={golden} dim={sky === "part"} />}

        {sky === "part" && (
          <>
            <Cloud seed={1} x={w * 0.22} y={130} size={120} light={L[0]} dark={L[1]} speed={26000} delay={0} />
            <Cloud seed={2} x={w * 0.86} y={230} size={100} light={L[0]} dark={L[1]} speed={21000} delay={800} op={0.85} />
            <Cloud seed={3} x={w * 0.5} y={310} size={80} light={L[0]} dark={L[1]} speed={17000} delay={400} op={0.6} />
          </>
        )}
        {(sky === "cloud" || sky === "rain") && (
          <>
            {/* Camada de trás (mais lenta) e camada da frente (mais rápida e escura). */}
            <Cloud seed={4} x={w * 0.1} y={60} size={170} light={tint.light[1]} dark={L[1]} speed={34000} delay={0} op={0.8} />
            <Cloud seed={5} x={w * 0.62} y={40} size={190} light={tint.light[1]} dark={L[1]} speed={38000} delay={600} op={0.8} />
            <Cloud seed={6} x={w * 0.95} y={130} size={150} light={tint.light[1]} dark={L[1]} speed={30000} delay={300} op={0.7} />
            <Cloud seed={7} x={w * 0.35} y={170} size={160} light={L[0]} dark={L[1]} speed={22000} delay={1200} />
            <Cloud seed={8} x={w * 0.82} y={250} size={130} light={L[0]} dark={L[1]} speed={19000} delay={200} op={0.9} />
            <Cloud seed={9} x={w * 0.05} y={280} size={120} light={L[0]} dark={L[1]} speed={24000} delay={900} op={0.75} />
          </>
        )}
        {sky === "rain" && (
          <>
            {farDrops.map((d, i) => <Drop key={`f${i}`} x={d.fx * w} len={d.len} speed={d.speed} delay={d.delay} op={d.op} thick={1} tint={dropTint} />)}
            {nearDrops.map((d, i) => <Drop key={`n${i}`} x={d.fx * w} len={d.len} speed={d.speed} delay={d.delay} op={d.op} thick={1.6} tint={dropTint} />)}
            {/* Véu de névoa da chuva. */}
            <LinearGradient colors={["rgba(150,170,180,0)", night ? "rgba(90,105,115,0.10)" : "rgba(150,170,180,0.12)", "rgba(150,170,180,0)"]} locations={[0.1, 0.45, 0.8]} style={StyleSheet.absoluteFill} />
          </>
        )}
        {/* Desce sempre até ao fundo da app. */}
        <LinearGradient colors={["rgba(11,15,12,0)", color.bg]} locations={[0.55, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, top: 0, overflow: "hidden" },
});
