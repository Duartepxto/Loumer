import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, useAnimatedProps, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import { clock, num, rideById, trackById, type Ride } from "../data/demo";
import { useNav } from "../nav/nav";
import { designEase } from "../theme/motion";
import { color } from "../theme/tokens";
import { Seg } from "../ui/Design";
import { DifficultyMark } from "../ui/DifficultyMark";
import { Demo, H2, Ico, Page, Rise, Round, T, styles as kit } from "../ui/Kit";
import { Lou } from "../ui/Lou";
import { MapTiles } from "../ui/MapTiles";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { DrawPath, regionFor } from "../ui/Trace";

const HERO = 400;
/** Cor por velocidade: cinzento-escuro lento, claro médio, amarelo rápido. */
const speedTint = ["#C8CFC6", color.accent, "#58655B", "#C8CFC6", color.accent];

const sign = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${num(Math.abs(v))}`;

/** Mapa do topo: o percurso pinta-se por velocidade, troço a troço, com o fantasma por perto. */
function Hero({ ride, width }: { ride: Ride; width: number }) {
  const pts = ride.points;
  const region = useMemo(() => regionFor(pts, width / HERO, 0.22), [pts, width]);
  const k = region.w / width;
  const n = speedTint.length;
  const chunks = speedTint.map((_, i) => {
    const a = Math.floor((i * (pts.length - 1)) / n);
    const b = Math.floor(((i + 1) * (pts.length - 1)) / n);
    return pts.slice(a, Math.max(b, a + 1) + 1);
  });
  const mid = pts[Math.floor(pts.length * 0.55)];
  const ghost = pts[Math.min(pts.length - 1, Math.floor(pts.length * 0.55) + 1)];
  return (
    <View style={{ height: HERO, backgroundColor: color.mapBg, overflow: "hidden" }}>
      <MapTiles x={region.x} y={region.y} w={region.w} h={region.h} scale={width / region.w} veil={0.55} />
      <Svg width={width} height={HERO} viewBox={`${region.x} ${region.y} ${region.w} ${region.h}`} style={StyleSheet.absoluteFill} accessibilityLabel="Percurso colorido pela velocidade">
        <DrawPath points={pts} tint={color.bg} width={12 * k} animate={false} />
        {chunks.map((c, i) => (
          <DrawPath key={i} points={c} tint={speedTint[i]} width={6 * k} delay={200 + i * 450} ms={500} />
        ))}
        <Circle cx={ghost[0]} cy={ghost[1]} r={9 * k} fill="none" stroke={color.text} strokeWidth={2.5 * k} strokeDasharray={`${3 * k} ${3 * k}`} />
        <Circle cx={mid[0]} cy={mid[1]} r={7 * k} fill={color.accent} stroke={color.bg} strokeWidth={3 * k} />
      </Svg>
      <View style={styles.legend}>
        <T s={12} c={color.support}>Lento</T>
        <View style={{ flexDirection: "row", gap: 3 }}>
          {["#58655B", "#C8CFC6", color.accent].map((c) => (
            <View key={c} style={{ width: 18, height: 5, borderRadius: 3, backgroundColor: c }} />
          ))}
        </View>
        <T s={12} c={color.support}>Rápido</T>
      </View>
    </View>
  );
}

const APath = Animated.createAnimatedComponent(Path);

/** Linha do fantasma que se desenha da esquerda para a direita. */
function Draw({ d, stroke }: { d: string; stroke: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = 0;
    p.value = withTiming(1, { duration: 1400, easing: designEase });
  }, [d, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: 420 * (1 - p.value) }));
  return <APath d={d} fill="none" stroke={stroke} strokeWidth={2.5} strokeDasharray="420 420" animatedProps={props} />;
}

/** Gráfico do fantasma: acima da linha vais atrás, abaixo vais à frente. */
export function GhostChart({ width, mine, top = 18 }: { width: number; mine: boolean; top?: number }) {
  const d = mine
    ? "M0 62 C20 64 50 70 80 76 C100 72 130 52 168 54 C200 60 230 100 276 118 C300 120 330 114 358 122"
    : "M0 62 C40 58 70 52 80 48 C110 42 140 32 168 28 C200 24 240 16 276 12 C300 10 330 8 358 6";
  const end = mine ? [358, 122] : [354, 6];
  const tint = mine ? color.accent : color.support;
  return (
    <Svg
      width={width}
      height={(width * 170) / 358}
      viewBox="0 0 358 170"
      style={{ marginTop: top }}
      accessibilityLabel={mine ? "Contra o teu melhor: perdes um pouco no S2, ganhas 1,9 s no S3 e acabas 2,0 s à frente" : "Contra o Tiago: vais perdendo tempo em todos os setores e acabas 13,6 s atrás"}
    >
      <SvgText x={0} y={12} fontSize={11} fontFamily="Inter_400Regular" fill={color.text2}>atrás</SvgText>
      <SvgText x={0} y={148} fontSize={11} fontFamily="Inter_400Regular" fill={color.text2}>à frente</SvgText>
      <Line x1={0} y1={62} x2={358} y2={62} stroke="#333E36" strokeWidth={1} />
      <G stroke={color.hairline}>
        {[80, 168, 276].map((x) => (
          <Line key={x} x1={x} y1={0} x2={x} y2={152} />
        ))}
      </G>
      <G key={mine ? "b" : "t"}>
        <AnimatedFill d={`${d} L358 62 Z`} fill={mine ? color.accent : color.text2} opacity={mine ? 0.14 : 0.12} />
        <Draw d={d} stroke={tint} />
        <Circle cx={end[0]} cy={end[1]} r={4} fill={tint} />
      </G>
      {["S1", "S2", "S3", "S4"].map((s, i) => (
        <SvgText key={s} x={[34, 118, 216, 310][i]} y={166} fontSize={11} fontWeight="600" fontFamily="Inter_600SemiBold" fill={color.text2}>
          {s}
        </SvgText>
      ))}
    </Svg>
  );
}

const AnimG = Animated.createAnimatedComponent(Path);
function AnimatedFill({ d, fill, opacity }: { d: string; fill: string; opacity: number }) {
  const o = useSharedValue(0);
  useEffect(() => {
    o.value = withDelay(900, withTiming(opacity, { duration: 500 }));
  }, [o, opacity]);
  const props = useAnimatedProps(() => ({ fillOpacity: o.value }));
  return <AnimG d={d} fill={fill} animatedProps={props} />;
}

export function RideScreen({ id }: { id: string }) {
  const ride = rideById(id);
  const { push, pop } = useNav();
  const { width } = useWindowDimensions();
  const top = useTopInset();
  const track = ride.trackId ? trackById(ride.trackId) : null;
  const [ghost, setGhost] = useState<"best" | "rival">("best");
  const mine = ghost === "best";
  const best = ride.sectorBest.reduce((a, b) => a + b, 0);
  const deltas = ride.sectorTimes.map((t, i) => Math.round((t - ride.sectorBest[i]) * 10) / 10);
  const maxGain = Math.max(0.1, ...deltas.map((d) => Math.abs(d)));
  const fastest = ride.speed.indexOf(Math.max(...ride.speed));
  const fastSector = Math.min(3, Math.floor((fastest / ride.speed.length) * (track?.sectors.length ?? 4))) + 1;
  const delta = ride.deltaBest ?? 0;

  return (
    <View style={kit.fill}>
      <Page back={false} padTop={false}>
        <Hero ride={ride} width={width} />
        <Rise i={2} style={{ paddingHorizontal: 16, paddingTop: 20 }}>
          <View style={styles.inline}>
            {track && <DifficultyMark level={track.difficulty} size={12} />}
            <T s={13} w="600">{ride.title}</T>
            <T s={13} c={color.text2}>· {ride.when.replace(" · ", ", ").replace(/^Ontem/, "ontem")}</T>
            <View style={{ marginLeft: "auto" }}>
              <Demo />
            </View>
          </View>
          <View style={styles.timeRow}>
            <T s={64} lh={64} w="800" ls={-0.05} num style={{ marginLeft: -2 }}>{clock(ride.trackTime ?? ride.totalTime, ride.trackTime !== null)}</T>
            {track && (
              <View style={{ alignItems: "flex-end", paddingBottom: 6 }}>
                <T s={20} w="800" num c={mine ? (delta <= 0 ? color.accent : color.support) : color.support}>
                  {mine ? `${sign(delta)} s` : "+13,6 s"}
                </T>
                <T s={12} c={color.text2}>vs. {mine ? "o teu melhor" : "Tiago"}</T>
              </View>
            )}
          </View>
          <View style={[styles.inline, { gap: 12, marginTop: 18 }]}>
            {[
              [`${Math.round(ride.avgSpeed)} km/h`, "Média"],
              [`${Math.round(ride.maxSpeed)} km/h`, `Máxima · S${fastSector}`],
              ["6", "Saltos"],
            ].map(([v, l]) => (
              <View key={l} style={{ flex: 1, gap: 2 }}>
                <T s={17} w="600" num>{v}</T>
                <T s={12} c={color.text2}>{l}</T>
              </View>
            ))}
          </View>
        </Rise>

        {track && (
          <>
            <View style={[kit.pad, { paddingTop: 32 }]}>
              <H2 right={<T s={13} c={color.text2}>ao longo da descida</T>}>Fantasma</H2>
              <Seg
                value={ghost}
                onChange={setGhost}
                bg={color.surface}
                style={{ marginTop: 14 }}
                options={[
                  { value: "best", label: `O teu melhor · ${clock(best, true)}` },
                  { value: "rival", label: "Tiago F. · 3:24,9" },
                ]}
              />
              <GhostChart width={width - 32} mine={mine} />
            </View>

            <View style={[kit.pad, { paddingTop: 30 }]}>
              <H2>Setores</H2>
              <View style={{ marginTop: 12 }}>
                {track.sectors.map((s, i) => {
                  const d = deltas[i] ?? 0;
                  const good = d < 0;
                  return (
                    <Animated.View key={s.name} entering={FadeIn.delay(300 + i * 60)} style={[styles.secRow, kit.lineTop, i === track.sectors.length - 1 && kit.lineBottom]}>
                      <View style={{ flex: 1, gap: 6 }}>
                        <T s={15} w="600">S{i + 1} · {s.name}</T>
                        <View style={styles.track}>
                          <View style={{ width: `${Math.max(12, (Math.abs(d) / maxGain) * 100)}%`, height: 4, borderRadius: 2, backgroundColor: good ? color.accent : "#58655B" }} />
                        </View>
                      </View>
                      <T s={16} w="600" num right style={{ width: 72 }}>{clock(ride.sectorTimes[i] ?? 0, true)}</T>
                      <T s={15} w="700" num right c={good ? color.accent : "#A8B2AA"} style={{ width: 64 }}>{sign(d)}</T>
                    </Animated.View>
                  );
                })}
              </View>
            </View>
          </>
        )}

        <Tap onPress={() => push({ name: "assistant" })} scaleTo={0.99} feedback="select" style={[styles.ask, kit.lineTop]}>
          <View style={styles.lou}>
            <Lou size={34} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T s={15} w="600">{track ? `Onde perco tempo no S${Math.max(1, deltas.indexOf(Math.max(...deltas)) + 1)}?` : "Como correu o passeio?"}</T>
            <T s={13} c={color.text2}>Pergunta ao Lou</T>
          </View>
          <Ico n="chevron" size={14} c={color.text2} />
        </Tap>
      </Page>

      <View pointerEvents="box-none" style={[kit.bar, { top: top + 10 }]}>
        <Round n="back" label="Voltar" onPress={pop} iconSize={20} />
        <Round n="share" label="Partilhar" onPress={() => push({ name: "share", id: ride.id, modal: true })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  timeRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 6 },
  legend: { position: "absolute", left: 16, bottom: 14, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: color.bg, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  secRow: { flexDirection: "row", alignItems: "center", height: 62 },
  track: { width: 120, height: 4, borderRadius: 2, backgroundColor: color.hairline },
  ask: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 28, marginHorizontal: 16, paddingVertical: 14 },
  lou: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
});
