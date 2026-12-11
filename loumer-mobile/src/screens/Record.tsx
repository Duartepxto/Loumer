import { useEffect, useMemo, useRef, useState } from "react";
import { glassStyle } from "../ui/LiquidGlass";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { tracks } from "../data/demo";
import { smoothPath } from "../data/geo";
import { usePosition } from "../state/position";
import { useHideTabBar, useNav } from "../nav/nav";
import { useRecording } from "../state/recording";
import type { Run } from "../state/detect";
import { haptic } from "../theme/haptics";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Seg } from "../ui/Design";
import { DifficultyMark } from "../ui/DifficultyMark";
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
        <MapTiles x={region.x} y={region.y} w={region.w} h={region.h} scale={width / region.w} veil={0.55} />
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
              : rec.real && here.outside
                ? "fora da zona do mapa · grava na mesma"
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
  // No telemóvel o mapa segue o teu percurso; na simulação mostra a pista de exemplo.
  const realTrail = rec.trail.length > 1 ? rec.trail : rec.trail.length === 1 ? [rec.trail[0], rec.trail[0]] : null;
  const region = useMemo(
    () => (rec.real && realTrail ? regionFor(realTrail, mapW / mapH, 0.3) : regionFor(route.points, mapW / mapH, 0.18)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mapW, rec.real, Math.floor(rec.trail.length / 10)],
  );
  const k = region.w / mapW;
  const trail = realTrail ?? [route.points[0], route.points[0]];
  const here = trail[trail.length - 1];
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
          <MapTiles x={region.x} y={region.y} w={region.w} h={region.h} scale={mapW / region.w} veil={0.5} />
        </View>
        <Svg width={mapW} height={mapH} viewBox={`${region.x} ${region.y} ${region.w} ${region.h}`} style={StyleSheet.absoluteFill} accessibilityLabel="Percurso gravado até agora">
          {!rec.real && <Path d={smoothPath(route.points)} stroke={color.text} strokeWidth={3 * k} strokeDasharray={`${1 * k} ${7 * k}`} strokeLinecap="round" fill="none" opacity={0.6} />}
          <Path d={smoothPath(trail)} stroke={color.bg} strokeWidth={10 * k} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d={smoothPath(trail)} stroke={color.accent} strokeWidth={5 * k} strokeLinecap="round" strokeLinejoin="round" fill="none" />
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

/** Traço de um setor que cresce da esquerda. */
function Grow({ tint, p }: { tint: string; p: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({ transform: [{ scaleX: p.value }] }));
  return <Animated.View style={[{ height: 4, borderRadius: 2, backgroundColor: tint, transformOrigin: "left" }, st]} />;
}

/** Diferença com sinal e décimas: −2,0 s / +0,4 s. */
const delta = (d: number) => `${d < 0 ? "−" : "+"}${Math.abs(d).toFixed(1).replace(".", ",")}`;

/** Uma descida encontrada: pista, tempo, diferença para o teu melhor e setores. */
function RunResult({ run, best }: { run: Run; best: { best: number | null; sectors: number[] | null } }) {
  const track = tracks.find((t) => t.id === run.trackId);
  const secs = useCountUp(run.time, { duration: 1000, delay: 300 });
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.value = withDelay(1200, withTiming(1, { duration: 600, easing: designEase }));
  }, [grow]);
  if (!track) return null;
  const d = best.best === null ? null : run.time - best.best;
  return (
    <View>
      <Rise i={3} style={[styles.inline, { marginTop: 22 }]}>
        <DifficultyMark level={track.difficulty} size={12} />
        <T s={17} w="600">{track.name}</T>
        <T s={15} c={color.text2}>{track.zone}</T>
      </Rise>
      <T s={92} lh={92} w="800" ls={-0.06} num style={{ marginTop: 6, marginLeft: -3 }} adjustsFontSizeToFit numberOfLines={1}>
        {fmt(secs)}
      </T>
      <Animated.View entering={rise(0, 1000)} style={[styles.inline, { alignItems: "baseline", gap: 10, marginTop: 8 }]}>
        {d === null ? (
          <T s={15} c={color.support}>A tua primeira descida nesta pista</T>
        ) : (
          <>
            <T s={22} w="800" num c={d <= 0 ? color.accent : "#A8B2AA"}>{delta(d)} s</T>
            <T s={15} c={color.support}>{d <= 0 ? "novo melhor pessoal" : "do teu melhor"}</T>
          </>
        )}
      </Animated.View>
      <View style={{ flexDirection: "row", gap: 6, marginTop: 26 }}>
        {run.sectors.map((v, i) => {
          const b = best.sectors?.[i];
          const good = b === undefined || v <= b;
          return (
            <Animated.View key={i} entering={rise(0, 1100 + i * 80)} style={{ flex: 1, gap: 8 }}>
              <Grow tint={good ? color.accent : "#38433B"} p={grow} />
              <T s={12} c={color.text2}>S{i + 1}</T>
              <T s={15} w="700" num c={good ? color.accent : "#A8B2AA"}>{b === undefined ? fmt(v) : delta(v - b)}</T>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

/** Fim de uma gravação: só o que foi medido. Se passou por pistas conhecidas, mostra o tempo de cada descida. */
function SavedReal({ onClose }: { onClose: () => void }) {
  const rec = useRecording();
  const top = useTopInset();
  const r = rec.last;
  const secs = useCountUp(r?.seconds ?? 0, { duration: 900, delay: 200 });
  if (!r) return null;
  const empty = r.points < 2;
  const runs = r.runs;
  // Com várias descidas, a grande é a mais rápida; as outras ficam numa lista por baixo.
  const main = runs.length ? runs.reduce((a, b, i) => (b.time < runs[a].time ? i : a), 0) : -1;
  return (
    <View style={styles.fill}>
      <View style={[styles.closeRow, { top: top + 10 }]}>
        <Round n="close" label="Fechar" iconSize={16} onPress={onClose} />
        {r.real ? <View /> : <Demo />}
      </View>
      <View style={[styles.savedBody, { top: top + 80 }]}>
        <Rise>
          <T s={13} w="700" c={empty ? color.accent : color.success}>
            {empty ? "Sem pontos de GPS" : r.real ? "Guardada no telemóvel" : "Gravação simulada"}
          </T>
        </Rise>
        <Rise i={1}>
          <T s={30} lh={33} w="800" ls={-0.03} style={{ marginTop: 8 }} accessibilityRole="header">
            {empty
              ? "Não deu para gravar"
              : runs.length === 1
                ? "Encontrámos 1 pista"
                : runs.length > 1
                  ? `Encontrámos ${runs.length} descidas`
                  : rec.mode === "descida"
                    ? "Descida gravada"
                    : "Passeio gravado"}
          </T>
        </Rise>
        {empty ? (
          <Rise i={2}>
            <T s={15} lh={22} c={color.support} style={{ marginTop: 10 }}>
              O GPS não chegou a dar a posição. Tenta num sítio com céu aberto e espera pelo sinal antes de começar.
            </T>
          </Rise>
        ) : main >= 0 ? (
          <>
            <RunResult run={runs[main]} best={r.bests[main]} />
            {runs.length > 1 && (
              <Rise i={5} style={{ marginTop: 22, gap: 8 }}>
                {runs.map((run, i) =>
                  i === main ? null : (
                    <View key={i} style={styles.inline}>
                      <T s={14} c={color.text2} style={{ flex: 1 }}>{tracks.find((t) => t.id === run.trackId)?.name}</T>
                      <T s={14} w="700" num>{fmt(run.time)}</T>
                    </View>
                  ),
                )}
              </Rise>
            )}
            <Rise i={6}>
              <T s={13} lh={19} num c={color.text2} style={{ marginTop: 22 }}>
                {(r.distanceM / 1000).toFixed(2).replace(".", ",")} km · −{Math.round(r.dropM)} m · {Math.round(r.maxSpeed)} km/h máx. · {r.points} pontos de GPS
              </T>
            </Rise>
          </>
        ) : (
          <>
            <T s={92} lh={92} w="800" ls={-0.06} num style={{ marginTop: 18, marginLeft: -3 }} adjustsFontSizeToFit numberOfLines={1}>
              {fmt(secs)}
            </T>
            <Rise i={3} style={{ flexDirection: "row", gap: 16, marginTop: 22 }}>
              {[
                [(r.distanceM / 1000).toFixed(2).replace(".", ","), " km", "Distância"],
                [`−${Math.round(r.dropM)}`, " m", "Desnível"],
                [String(Math.round(r.maxSpeed)), " km/h", "Máxima"],
              ].map(([v, u, l]) => (
                <View key={l} style={{ flex: 1, gap: 2 }}>
                  <T s={28} w="800" ls={-0.03} num>
                    {v}
                    <T s={14} w="600" c={color.text2}>{u}</T>
                  </T>
                  <T s={12} c={color.text2}>{l}</T>
                </View>
              ))}
            </Rise>
            <Rise i={4}>
              <T s={13} lh={19} num c={color.text2} style={{ marginTop: 26 }}>
                {r.points} pontos de GPS. {rec.mode === "descida" ? "Não passaste pela partida e pela meta de nenhuma pista conhecida, por isso não há tempo de pista." : "No modo passeio não se procuram pistas."}
              </T>
            </Rise>
          </>
        )}
      </View>
      <View style={styles.savedButtons}>
        <Tap onPress={onClose} scaleTo={0.96} style={[styles.btn58, { backgroundColor: color.accent }]}>
          <T s={17} w="800" c={color.onAccent}>Feito</T>
        </Tap>
      </View>
    </View>
  );
}

function Saved({ onClose }: { onClose: () => void }) {
  const { push } = useNav();
  const top = useTopInset();
  const secs = useCountUp(218.5, { duration: 1000, delay: 300 });
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.value = withDelay(1600, withTiming(1, { duration: 600, easing: designEase }));
  }, [grow]);
  const enter = useSharedValue(0);
  useEffect(() => {
    enter.value = withTiming(1, { duration: 500, easing: designEase });
  }, [enter]);
  const modal = useAnimatedStyle(() => ({ opacity: enter.value, transform: [{ translateY: (1 - enter.value) * 64 }] }));
  const sectors = [
    ["S1", "−0,8", true],
    ["S2", "+0,3", false],
    ["S3", "−1,9", true],
    ["S4", "+0,4", false],
  ] as const;
  return (
    <Animated.View style={[styles.fill, modal]}>
      <View style={[styles.closeRow, { top: top + 10 }]}>
        <Round n="close" label="Fechar" iconSize={16} onPress={onClose} />
        <Demo />
      </View>

      <View style={[styles.savedBody, { top: top + 72 }]}>
        <Rise style={styles.inline12}>
          <View style={styles.louWrap}>
            <Lou size={48} />
          </View>
          <View style={{ gap: 2, flex: 1 }}>
            <T s={13} w="700" c={color.accent}>Novo melhor pessoal</T>
            <T s={14} c={color.support}>“Limpaste as raízes. Finalmente.”</T>
          </View>
        </Rise>
        <Rise i={2}>
          <T s={30} lh={33} w="800" ls={-0.03} style={{ marginTop: 28 }} accessibilityRole="header">Encontrámos 1 pista</T>
        </Rise>
        <Rise i={3} style={[styles.inline, { marginTop: 26 }]}>
          <DifficultyMark level={route.difficulty} size={12} />
          <T s={17} w="600">{route.name}</T>
          <T s={15} c={color.text2}>{route.zone}</T>
        </Rise>
        <T s={92} lh={92} w="800" ls={-0.06} num style={{ marginTop: 6, marginLeft: -3 }} adjustsFontSizeToFit numberOfLines={1}>
          {fmt(secs)}
        </T>
        <Animated.View entering={rise(0, 1300)} style={[styles.inline, { alignItems: "baseline", gap: 10, marginTop: 8 }]}>
          <T s={22} w="800" num c={color.accent}>−2,0 s</T>
          <T s={15} c={color.support}>do teu melhor</T>
          <T s={15} num c={color.text2} style={{ marginLeft: "auto" }}>38.º de 412</T>
        </Animated.View>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 30 }}>
          {sectors.map(([s, v, good], i) => (
            <Animated.View key={s} entering={rise(0, 1480 + i * 80)} style={{ flex: 1, gap: 8 }}>
              <Grow tint={good ? color.accent : "#38433B"} p={grow} />
              <T s={12} c={color.text2}>{s}</T>
              <T s={15} w="700" num c={good ? color.accent : "#A8B2AA"}>{v}</T>
            </Animated.View>
          ))}
        </View>
      </View>

      <Animated.View entering={rise(0, 1800)} style={styles.savedButtons}>
        <Tap onPress={() => push({ name: "ride", id: "r1" })} scaleTo={0.96} style={[styles.btn58, { backgroundColor: color.accent }]}>
          <T s={17} w="800" c={color.onAccent}>Ver análise</T>
        </Tap>
        <Tap onPress={() => push({ name: "share", id: "r1", modal: true })} scaleTo={0.96} style={[styles.btn58, { backgroundColor: color.surface3 }]}>
          <T s={17} w="600">Partilhar</T>
        </Tap>
      </Animated.View>
    </Animated.View>
  );
}

export function RecordScreen() {
  const rec = useRecording();
  const [saved, setSaved] = useState(false);
  const { tab, stack } = useNav();
  const live = rec.phase === "recording" || rec.phase === "paused" || rec.phase === "countdown";
  // A gravar e no fim a barra de baixo sai: o ecrã é todo da gravação.
  useHideTabBar(tab === "record" && stack.length === 0 && (live || saved));
  if (saved) return rec.real || (rec.last?.runs.length ?? 0) > 0 ? <SavedReal onClose={() => setSaved(false)} /> : <Saved onClose={() => setSaved(false)} />;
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
  savedButtons: { position: "absolute", left: 16, right: 16, bottom: 44, gap: 10 },
  btn58: { height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center" },
});
