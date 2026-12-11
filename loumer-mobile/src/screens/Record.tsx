import { useEffect, useRef, useState } from "react";
import { glassStyle } from "../ui/LiquidGlass";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { tracks } from "../data/demo";
import { smoothPath, type Pt } from "../data/geo";
import { usePosition } from "../state/position";
import { useHideTabBar, useNav } from "../nav/nav";
import { useRecording } from "../state/recording";
import { deleteRide, useMyRides } from "../state/myRides";
import { RideForm } from "./SaveRide";
import { weekStart } from "../state/myRidesShared";
import { haptic } from "../theme/haptics";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Seg } from "../ui/Design";
import { Demo, Ico, Rise, Round, T } from "../ui/Kit";
import { Lou } from "../ui/Lou";
import { MapTiles } from "../ui/MapTiles";
import { useCountUp } from "../ui/CountUp";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { regionFor } from "../ui/Trace";

const route = tracks[0];

/** Tempo com décimas: 2:14,7. */
function fmt(t: number) {
  const m = Math.floor(t / 60);
  const r = t - m * 60;
  return `${m}:${r < 10 ? "0" : ""}${r.toFixed(1).replace(".", ",")}`;
}

/** Anel que cresce e desaparece, por trás de um ponto (posição, gravação). */
function Pulse({ size, tint, ms, delay = 0 }: { size: number; tint: string; ms: number; delay?: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withTiming(1, { duration: ms, easing: Easing.out(Easing.quad) }), -1, false));
  }, [p, ms, delay]);
  const st = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - p.value), transform: [{ scale: 0.6 + p.value * 2 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", width: size, height: size, borderRadius: size / 2, backgroundColor: tint }, st]} />;
}

/* ---------- Pronto ---------- */

function Ready({ onStart }: { onStart: () => void }) {
  const { width } = useWindowDimensions();
  const top = useTopInset();
  const rec = useRecording();
  const H = 520;
  const w = 300;
  // Centra na tua posição real se o GPS já a deu; senão, a de demonstração.
  const here = usePosition();
  const region = { x: here.x - w / 2, y: here.y - (w * H) / width / 2, w, h: (w * H) / width };
  const descent = rec.mode === "descida";
  return (
    <View style={styles.fill}>
      <View style={{ height: H, opacity: 0.85 }}>
        <MapTiles x={region.x} y={region.y} w={region.w} h={region.h} scale={width / region.w} veil={0.12} />
      </View>
      <LinearGradient colors={["rgba(11,15,12,0)", color.bg]} style={{ position: "absolute", left: 0, right: 0, top: H - 140, height: 140 }} pointerEvents="none" />
      <View style={[styles.center, { top: H / 2 - 7, left: width / 2 - 7 }]} pointerEvents="none">
        <Pulse size={28} tint={color.gps} ms={2200} />
        <Pulse size={28} tint={color.gps} ms={2200} delay={1100} />
        <View style={styles.gpsDot} />
      </View>

      <View style={[styles.topRow, { top: top + 14 }]}>
        <T s={34} w="800" ls={-0.035} accessibilityRole="header">Gravar</T>
        {!rec.real && <Demo />}
      </View>

      <Rise i={2} style={[styles.readyBox, { top: H + 28 }]}>
        <View style={styles.inline}>
          <View style={[styles.dot8, { backgroundColor: rec.real ? color.gps : color.success }]} />
          <T s={15} w="600">{rec.real ? (here.demo ? "GPS" : "GPS pronto") : "GPS pronto"}</T>
          <T s={15} num c={color.text2} numberOfLines={1} style={{ flexShrink: 1 }}>
            {rec.real && !here.demo && here.accuracy !== null
              ? `± ${Math.round(here.accuracy)} m · grava com o ecrã bloqueado`
              : rec.real
              ? descent
                ? "liga ao começar · grava com o ecrã bloqueado"
                : "liga ao começar · conta para a série"
              : descent
                ? "± 3 m · Sameiro, partida a 40 m"
                : "± 3 m · conta para a série, sem tempos"}
          </T>
        </View>
        {rec.error && (
          <View style={styles.error} accessibilityLiveRegion="polite">
            <T s={14} w="600" c={color.accent}>{rec.error}</T>
          </View>
        )}
        <Seg
          value={rec.mode}
          onChange={(m) => rec.dispatch({ type: "mode", mode: m })}
          bg={color.surface}
          style={{ borderRadius: 14 }}
          options={[
            { value: "descida", label: "Descida" },
            { value: "passeio", label: "Passeio" },
          ]}
        />
        <Tap onPress={onStart} scaleTo={0.96} feedback="medium" accessibilityLabel="Começar a gravar" style={styles.startBtn}>
          <View style={[styles.dot14, { backgroundColor: color.onAccent }]} />
          <T s={18} w="800" ls={-0.01} c={color.onAccent}>Gravar</T>
        </Tap>
      </Rise>
    </View>
  );
}

/* ---------- A gravar ---------- */

function Live({ onFinish }: { onFinish: () => void }) {
  const { width } = useWindowDimensions();
  const top = useTopInset();
  const rec = useRecording();
  const running = rec.phase === "recording";
  // Décimas entre os segundos do relógio da gravação, só para o tempo correr suave.
  const [frac, setFrac] = useState(0);
  const last = useRef({ e: rec.elapsed, at: Date.now() });
  useEffect(() => {
    last.current = { e: rec.elapsed, at: Date.now() };
  }, [rec.elapsed]);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setFrac(Math.min(0.9, (Date.now() - last.current.at) / 1000)), 100);
    return () => clearInterval(id);
  }, [running]);
  const t = rec.elapsed + (running ? frac : 0);

  // Entrada em zoom, a partir do botão Gravar.
  const z = useSharedValue(0);
  useEffect(() => {
    z.value = withTiming(1, { duration: 460, easing: designEase });
  }, [z]);
  const zoom = useAnimatedStyle(() => ({ opacity: z.value, transform: [{ translateY: (1 - z.value) * 40 }, { scale: 0.92 + z.value * 0.08 }] }));

  const mapW = width - 32;
  const mapH = 250;
  // No telemóvel o mapa segue-te: antes do primeiro ponto, centra na posição do GPS;
  // depois, enquadra o percurso. Na simulação (browser) mostra a pista de exemplo.
  const pos = usePosition();
  const realTrail = rec.trail.length > 1 ? rec.trail : rec.trail.length === 1 ? [rec.trail[0], rec.trail[0]] : null;
  const live: Pt | null = realTrail ? realTrail[realTrail.length - 1] : rec.real && !pos.demo ? [pos.x, pos.y] : null;
  const regionRef = useRef<ReturnType<typeof regionFor> | null>(null);
  const region = (() => {
    const prev = regionRef.current;
    const pts = realTrail ?? (live ? [live, live] : null);
    if (!rec.real || !pts) return (regionRef.current = regionFor(route.points, mapW / mapH, 0.18));
    // Recalcula ao fim de 10 pontos novos ou se a posição ficar perto da borda (ou fora) do mapa.
    const near = (r: { x: number; y: number; w: number; h: number }, p: Pt) =>
      p[0] > r.x + r.w * 0.12 && p[0] < r.x + r.w * 0.88 && p[1] > r.y + r.h * 0.12 && p[1] < r.y + r.h * 0.88;
    const bucket = Math.floor(rec.trail.length / 10);
    if (prev && live && near(prev, live) && (prev as { b?: number }).b === bucket) return prev;
    const r = Object.assign(regionFor(pts, mapW / mapH, 0.3), { b: bucket });
    regionRef.current = r;
    return r;
  })();
  const k = region.w / mapW;
  const trail = realTrail ?? [];
  const here = live ?? route.points[0];
  const hx = ((here[0] - region.x) / region.w) * mapW;
  const hy = ((here[1] - region.y) / region.h) * mapH;

  return (
    <Animated.View style={[styles.fill, zoom]}>
      <View style={[styles.liveTop, { top: top + 18 }]}>
        <View style={{ width: 10, height: 10, alignItems: "center", justifyContent: "center" }}>
          {running && <Pulse size={10} tint={color.accent} ms={1600} />}
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: running ? color.accent : "#58655B" }} />
        </View>
        <T s={15} w="700">{running ? "A gravar" : "Em pausa"}</T>
        <T s={15} c={color.text2}>{rec.mode === "descida" ? "Descida" : "Passeio"}</T>
        <View style={{ marginLeft: "auto" }}>
          {rec.real ? <T s={13} num c={color.text2}>{rec.accuracy !== null ? `± ${Math.round(rec.accuracy)} m` : "à procura de GPS"}</T> : <Demo />}
        </View>
      </View>

      <View style={[styles.liveNumbers, { top: top + 72 }]}>
        <T s={13} w="600" c={color.text2}>Tempo</T>
        <T s={112} lh={112} w="800" ls={-0.06} num c={running ? color.text : color.text2} style={{ marginLeft: -4 }} adjustsFontSizeToFit numberOfLines={1}>
          {fmt(t)}
        </T>
        <View style={{ flexDirection: "row", gap: 16, marginTop: 22 }}>
          {[
            [(rec.distanceM / 1000).toFixed(2).replace(".", ","), " km", "Distância"],
            [`−${Math.round(rec.drop)}`, " m", "Desnível"],
          ].map(([v, u, l]) => (
            <View key={l} style={{ flex: 1, gap: 2 }}>
              <T s={44} lh={44} w="800" ls={-0.04} num>
                {v}
                <T s={18} w="600" c={color.text2}>{u}</T>
              </T>
              <T s={13} c={color.text2}>{l}</T>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.mapCard, { top: top + 356, width: mapW, height: mapH }]}>
        <View style={[StyleSheet.absoluteFill, { opacity: 0.85 }]}>
          <MapTiles x={region.x} y={region.y} w={region.w} h={region.h} scale={mapW / region.w} veil={0.12} />
        </View>
        <Svg width={mapW} height={mapH} viewBox={`${region.x} ${region.y} ${region.w} ${region.h}`} style={StyleSheet.absoluteFill} accessibilityLabel="Percurso gravado até agora">
          {!rec.real && <Path d={smoothPath(route.points)} stroke={color.text} strokeWidth={3 * k} strokeDasharray={`${1 * k} ${7 * k}`} strokeLinecap="round" fill="none" opacity={0.6} />}
          {trail.length > 1 && <Path d={smoothPath(trail)} stroke={color.bg} strokeWidth={10 * k} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
          {trail.length > 1 && <Path d={smoothPath(trail)} stroke={color.accent} strokeWidth={5 * k} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
        </Svg>
        <View style={[styles.center, { left: hx - 7, top: hy - 7 }]} pointerEvents="none">
          <Pulse size={20} tint={color.accent} ms={1800} />
          <View style={[styles.gpsDot, { backgroundColor: color.accent }]} />
        </View>
        {rec.detected && (
          <View style={styles.mapLabel}>
            <T s={13} w="600">{route.name} · S{rec.sector + 1}</T>
          </View>
        )}
      </View>

      <View style={styles.liveButtons}>
        <Tap
          onPress={() => {
            haptic.medium();
            rec.dispatch({ type: running ? "pause" : "resume" });
          }}
          scaleTo={0.96}
          feedback="none"
          style={[styles.bigBtn, { backgroundColor: color.surface3 }]}
          accessibilityLabel={running ? "Pausar" : "Retomar"}
        >
          <Svg width={16} height={18} viewBox="0 0 16 18" fill={color.text}>
            {running ? (
              <>
                <Rect x={1} y={1} width={5} height={16} rx={1.5} />
                <Rect x={10} y={1} width={5} height={16} rx={1.5} />
              </>
            ) : (
              <Path d="M2 1.5v15l13-7.5z" />
            )}
          </Svg>
          <T s={18} w="700">{running ? "Pausar" : "Retomar"}</T>
        </Tap>
        {/* Terminar acaba logo: sem confirmação, como pedido. */}
        <Tap onPress={onFinish} scaleTo={0.96} feedback="heavy" style={[styles.bigBtn, { backgroundColor: color.accent }]} accessibilityLabel="Terminar gravação">
          <View style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: color.onAccent }} />
          <T s={18} w="800" c={color.onAccent}>Terminar</T>
        </Tap>
      </View>
    </Animated.View>
  );
}

/* ---------- Guardado ---------- */

/* ---------- Fim da volta: recompensa ---------- */

const burstColors = [color.accent, color.accent, color.success, color.text, "#4FC3F7", "#FF8A3D"];
const rnd = (i: number, n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
const pieces = Array.from({ length: 34 }, (_, i) => ({
  angle: -Math.PI / 2 + (rnd(i, 1) - 0.5) * Math.PI * 1.5,
  speed: 260 + rnd(i, 2) * 320,
  spin: (rnd(i, 3) - 0.5) * 900,
  w: 5 + rnd(i, 4) * 6,
  h: 8 + rnd(i, 5) * 8,
  tint: burstColors[i % burstColors.length],
  delay: rnd(i, 6) * 120,
}));

/** Um papelinho que salta do centro e cai com a gravidade. */
function Piece({ p, d }: { p: SharedValue<number>; d: (typeof pieces)[number] }) {
  const st = useAnimatedStyle(() => {
    const t = Math.max(0, p.value - d.delay / 1600);
    const x = Math.cos(d.angle) * d.speed * t;
    const y = Math.sin(d.angle) * d.speed * t + 420 * t * t;
    return {
      opacity: t <= 0 ? 0 : 1 - Math.max(0, (t - 0.55) / 0.4),
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${d.spin * t}deg` }],
    };
  });
  return <Animated.View style={[{ position: "absolute", width: d.w, height: d.h, borderRadius: 2, backgroundColor: d.tint }, st]} />;
}

/** O momento da recompensa: o Lou salta num círculo amarelo e rebentam papelinhos à volta. */
function Burst() {
  const pop = useSharedValue(0);
  const fly = useSharedValue(0);
  const ring = useSharedValue(0);
  useEffect(() => {
    pop.value = withDelay(150, withSpring(1, { damping: 9, stiffness: 160 }));
    ring.value = withDelay(150, withTiming(1, { duration: 900, easing: designEase }));
    fly.value = withDelay(220, withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }));
    const t = setTimeout(() => haptic.success(), 220);
    return () => clearTimeout(t);
  }, [pop, fly, ring]);
  const disc = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const wave = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - ring.value), transform: [{ scale: 0.6 + ring.value * 1.9 }] }));
  return (
    <View style={styles.burst}>
      <Animated.View style={[styles.burstRing, wave]} />
      {pieces.map((d, i) => <Piece key={i} p={fly} d={d} />)}
      <Animated.View style={[styles.burstDisc, disc]}>
        <Lou size={58} />
      </Animated.View>
    </View>
  );
}

/** Frase do Lou para o fim da volta, a partir do que foi medido (nada inventado). */
function louLine(r: { distanceM: number; dropM: number; maxSpeed: number }, nthThisWeek: number) {
  if (nthThisWeek === 1) return "Primeira da semana. Começou.";
  if (nthThisWeek >= 3) return `${nthThisWeek}.ª esta semana. Estás lançado.`;
  if (r.maxSpeed >= 45) return `${Math.round(r.maxSpeed)} km/h lá em baixo. Calma aí.`;
  if (r.dropM >= 150) return `${Math.round(r.dropM)} m a descer. Bem pago.`;
  return "Mais uma para o bolso.";
}

/** Número que conta até ao valor, para os dados da volta. */
function Stat({ value, decimals = 0, prefix = "", unit, label, i }: { value: number; decimals?: number; prefix?: string; unit: string; label: string; i: number }) {
  const v = useCountUp(value, { duration: 900, delay: 900 + i * 120 });
  return (
    <Animated.View entering={rise(0, 850 + i * 120)} style={{ flex: 1, gap: 2 }}>
      <T s={28} w="800" ls={-0.03} num>
        {prefix}{v.toFixed(decimals).replace(".", ",")}
        <T s={14} w="600" c={color.text2}>{unit}</T>
      </T>
      <T s={12} c={color.text2}>{label}</T>
    </Animated.View>
  );
}

/**
 * Fim de uma volta. Primeiro a recompensa (o Lou, os papelinhos, o tempo a contar), depois os números medidos.
 * As pistas e os setores ficam para dentro da volta ("Ver volta"): aqui é só celebrar.
 */
function Finished({ onClose }: { onClose: () => void }) {
  const rec = useRecording();
  const { push } = useNav();
  const top = useTopInset();
  const mine = useMyRides();
  const r = rec.last;
  const secs = useCountUp(r?.seconds ?? 0, { duration: 1100, delay: 500 });
  const [form, setForm] = useState(false);
  const [discard, setDiscard] = useState(false);
  if (!r) return null;
  const empty = r.points < 2;
  const week = weekStart();
  const nth = mine.filter((m) => m.started >= week && m.mode === rec.mode).length;
  const close = onClose;
  const open = () => {
    onClose();
    if (r.rideId !== null) push({ name: "myRide", id: String(r.rideId) });
  };
  if (form && r.rideId !== null) {
    return (
      <View style={[styles.fill, { paddingTop: top + 64 }]}>
        <View style={[styles.closeRow, { top: top + 10 }]}>
          <Round n="back" label="Voltar" iconSize={18} onPress={() => setForm(false)} />
          <T s={17} w="700">Guardar volta</T>
          {r.real ? <View style={{ width: 44 }} /> : <Demo />}
        </View>
        <RideForm rideId={r.rideId} onDone={open} />
      </View>
    );
  }
  if (empty) {
    return (
      <View style={styles.fill}>
        <View style={[styles.closeRow, { top: top + 10 }]}>
          <Round n="close" label="Fechar" iconSize={16} onPress={close} />
          {r.real ? <View /> : <Demo />}
        </View>
        <View style={[styles.savedBody, { top: top + 80 }]}>
          <T s={13} w="700" c={color.accent}>Sem pontos de GPS</T>
          <T s={30} lh={33} w="800" ls={-0.03} style={{ marginTop: 8 }} accessibilityRole="header">Não deu para gravar</T>
          <T s={15} lh={22} c={color.support} style={{ marginTop: 10 }}>
            O GPS não chegou a dar a posição. Tenta num sítio com céu aberto e espera pelo sinal antes de começar.
          </T>
        </View>
        <View style={styles.savedButtons}>
          <Tap onPress={close} scaleTo={0.96} style={[styles.btn58, { backgroundColor: color.accent }]}>
            <T s={17} w="800" c={color.onAccent}>Feito</T>
          </Tap>
        </View>
      </View>
    );
  }
  return (
    <View style={styles.fill}>
      <View style={[styles.closeRow, { top: top + 10 }]}>
        <Round n="close" label="Fechar" iconSize={16} onPress={close} />
        {r.real ? <View /> : <Demo />}
      </View>
      <View style={[styles.savedBody, { top: top + 76, alignItems: "center" }]}>
        <Burst />
        <Animated.View entering={rise(0, 450)} style={{ alignItems: "center", marginTop: 6 }}>
          <T s={13} w="700" c={color.success}>{r.real ? "Guardada no telemóvel" : "Gravação simulada"}</T>
          <T s={30} lh={34} w="800" ls={-0.03} center style={{ marginTop: 6 }} accessibilityRole="header">
            {rec.mode === "descida" ? "Descida feita!" : "Passeio feito!"}
          </T>
          <T s={15} c={color.support} center style={{ marginTop: 4 }}>{louLine(r, nth)}</T>
        </Animated.View>
        <T s={88} lh={90} w="800" ls={-0.06} num center style={{ marginTop: 18 }} adjustsFontSizeToFit numberOfLines={1}>
          {fmt(secs)}
        </T>
        <View style={{ flexDirection: "row", gap: 16, marginTop: 18, alignSelf: "stretch" }}>
          <Stat value={r.distanceM / 1000} decimals={2} unit=" km" label="Distância" i={0} />
          <Stat value={r.dropM} prefix="−" unit=" m" label="Desnível" i={1} />
          <Stat value={r.maxSpeed} unit=" km/h" label="Máxima" i={2} />
        </View>
      </View>
      <Animated.View entering={rise(0, 1300)} style={styles.savedButtons}>
        <Tap onPress={() => (r.rideId !== null ? setForm(true) : close())} scaleTo={0.96} style={[styles.btn58, { backgroundColor: color.accent }]}>
          <T s={17} w="800" c={color.onAccent}>Dar nome e guardar</T>
        </Tap>
        <Tap
          onPress={() => {
            if (!discard) return setDiscard(true);
            if (r.rideId !== null) deleteRide(r.rideId);
            close();
          }}
          scaleTo={0.96}
          style={[styles.btn58, { backgroundColor: discard ? "rgba(230,90,70,0.16)" : color.surface3 }]}
        >
          <T s={17} w="600" c={discard ? "#F08A78" : color.text}>{discard ? "Toca outra vez para descartar" : "Descartar"}</T>
        </Tap>
      </Animated.View>
    </View>
  );
}

export function RecordScreen() {
  const rec = useRecording();
  const [saved, setSaved] = useState(false);
  const { tab, stack } = useNav();
  const live = rec.phase === "recording" || rec.phase === "paused" || rec.phase === "countdown";
  // A gravar e no fim a barra de baixo sai: o ecrã é todo da gravação.
  useHideTabBar(tab === "record" && stack.length === 0 && (live || saved));
  if (saved) return <Finished onClose={() => setSaved(false)} />;
  if (live) {
    return (
      <Live
        onFinish={async () => {
          await rec.finish();
          setSaved(true);
        }}
      />
    );
  }
  return <Ready onStart={() => void rec.start()} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  center: { position: "absolute", width: 14, height: 14, alignItems: "center", justifyContent: "center" },
  gpsDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: color.gps, borderWidth: 3, borderColor: color.text },
  topRow: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  readyBox: { position: "absolute", left: 16, right: 16, gap: 20 },
  inline: { flexDirection: "row", alignItems: "center", gap: 10 },
  inline12: { flexDirection: "row", alignItems: "center", gap: 12 },
  dot8: { width: 8, height: 8, borderRadius: 4 },
  dot14: { width: 14, height: 14, borderRadius: 7 },
  startBtn: { height: 64, borderRadius: 32, backgroundColor: color.accent, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  liveTop: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 10 },
  liveNumbers: { position: "absolute", left: 16, right: 16 },
  mapCard: { position: "absolute", left: 16, borderRadius: 22, overflow: "hidden", backgroundColor: color.surface },
  mapLabel: { position: "absolute", left: 14, bottom: 12, ...glassStyle(0.6), paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  liveButtons: { position: "absolute", left: 16, right: 16, bottom: 44, flexDirection: "row", gap: 12 },
  bigBtn: { flex: 1, height: 68, borderRadius: 34, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  closeRow: { position: "absolute", left: 8, right: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  savedBody: { position: "absolute", left: 16, right: 16 },
  louWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
  error: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: "rgba(242,209,58,0.10)" },
  burst: { width: 120, height: 120, alignItems: "center", justifyContent: "center" },
  burstDisc: { width: 96, height: 96, borderRadius: 48, backgroundColor: color.accent, alignItems: "center", justifyContent: "center" },
  burstRing: { position: "absolute", width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: color.accent },
  savedButtons: { position: "absolute", left: 16, right: 16, bottom: 44, gap: 10 },
  btn58: { height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center" },
});
