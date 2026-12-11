import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, useAnimatedProps, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import { clock, friendRuns, friends, num, rideById, rides, trackById, type Ride } from "../data/demo";
import type { Pt } from "../data/geo";
import { sectorColor, timeColor } from "../theme/sectors";
import { useNav } from "../nav/nav";
import { designEase } from "../theme/motion";
import { color } from "../theme/tokens";
import { Seg, ToggleRow } from "../ui/Design";
import { DifficultyMark } from "../ui/DifficultyMark";
import { Demo, H2, Ico, Page, Rise, Round, T, styles as kit } from "../ui/Kit";
import { Lou } from "../ui/Lou";
import { MapTiles } from "../ui/MapTiles";
import { useTopInset } from "../ui/Screen";
import { glassStyle } from "../ui/LiquidGlass";
import { Tap } from "../ui/Tap";
import { DrawPath, regionFor } from "../ui/Trace";

const HERO = 380;

const sign = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${num(Math.abs(v))}`;

/**
 * Ligação até à partida (demonstração): o caminho que fizeste antes da pista,
 * para mostrar a diferença entre "só a pista" e "volta toda".
 */
function approachFor(pts: Pt[]): Pt[] {
  const a = pts[0];
  const b = pts[Math.min(6, pts.length - 1)];
  const len = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  const dx = (a[0] - b[0]) / len;
  const dy = (a[1] - b[1]) / len;
  const out: Pt[] = [];
  for (let k = 14; k >= 1; k--) {
    const w = Math.sin(k * 0.9) * 6;
    out.push([a[0] + dx * k * 9 - dy * w, a[1] + dy * k * 9 + dx * w]);
  }
  out.push(a);
  return out;
}

/** Mapa do topo: cada setor com a sua cor, marcas onde muda de setor e o fantasma por perto. */
function Hero({ ride, width, sectors, full }: { ride: Ride; width: number; sectors: number; full: boolean }) {
  const pts = ride.points;
  const approach = useMemo(() => approachFor(pts), [pts]);
  const all = useMemo(() => [...approach, ...pts], [approach, pts]);
  const region = useMemo(() => regionFor(full ? all : pts, width / HERO, 0.22), [full, all, pts, width]);
  const k = region.w / width;
  const chunks = Array.from({ length: sectors }, (_, i) => {
    const a = Math.floor((i * (pts.length - 1)) / sectors);
    const b = Math.floor(((i + 1) * (pts.length - 1)) / sectors);
    return pts.slice(a, Math.max(b, a + 1) + 1);
  });
  const mid = pts[Math.floor(pts.length * 0.55)];
  const ghost = pts[Math.min(pts.length - 1, Math.floor(pts.length * 0.55) + 1)];
  return (
    <View style={{ height: HERO, backgroundColor: color.mapBg, overflow: "hidden" }}>
      <MapTiles x={region.x} y={region.y} w={region.w} h={region.h} scale={width / region.w} veil={0.12} />
      <Svg key={full ? "full" : "track"} width={width} height={HERO} viewBox={`${region.x} ${region.y} ${region.w} ${region.h}`} style={StyleSheet.absoluteFill} accessibilityLabel="Percurso com cada setor na sua cor">
        {full && <DrawPath points={approach} tint="#8C978E" width={4 * k} delay={0} ms={600} />}
        <DrawPath points={pts} tint={color.bg} width={12 * k} animate={false} />
        {chunks.map((c, i) => (
          <DrawPath key={i} points={c} tint={sectorColor(i)} width={6 * k} delay={(full ? 500 : 200) + i * 380} ms={420} />
        ))}
        {chunks.slice(1).map((c, i) => (
          <Circle key={`m${i}`} cx={c[0][0]} cy={c[0][1]} r={5 * k} fill={color.bg} stroke={sectorColor(i + 1)} strokeWidth={2.5 * k} />
        ))}
        <Circle cx={ghost[0]} cy={ghost[1]} r={9 * k} fill="none" stroke={color.text} strokeWidth={2.5 * k} strokeDasharray={`${3 * k} ${3 * k}`} />
        <Circle cx={mid[0]} cy={mid[1]} r={7 * k} fill={color.accent} stroke={color.bg} strokeWidth={3 * k} />
      </Svg>
      <View style={styles.legend}>
        {chunks.map((_, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <View style={{ width: 14, height: 5, borderRadius: 3, backgroundColor: sectorColor(i) }} />
            <T s={12} w="600" c={color.support}>S{i + 1}</T>
          </View>
        ))}
        {full && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: "#8C978E" }} />
            <T s={12} c={color.text2}>ligação</T>
          </View>
        )}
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

/**
 * Gráfico do fantasma a partir dos tempos por setor: em cada fim de setor, quanto vais à frente
 * ou atrás de quem comparas (acumulado). Acima da linha vais atrás, abaixo vais à frente.
 */
export function GhostChart({ width, me, other, top = 18 }: { width: number; me: number[]; other: number[]; top?: number }) {
  const n = Math.min(me.length, other.length);
  const gaps = [0];
  for (let i = 0; i < n; i++) gaps.push(gaps[i] + (me[i] - other[i]));
  const span = Math.max(2, ...gaps.map(Math.abs));
  const W = 358;
  const MID = 62;
  const xs = gaps.map((_, i) => (i * W) / n);
  const ys = gaps.map((g) => MID - (g / span) * 52);
  // Curva suave entre os pontos (controlos a meio caminho, na horizontal).
  let d = `M0 ${MID}`;
  for (let i = 1; i < xs.length; i++) {
    const cx = (xs[i - 1] + xs[i]) / 2;
    d += ` C${cx} ${ys[i - 1]} ${cx} ${ys[i]} ${xs[i]} ${ys[i]}`;
  }
  const final = gaps[gaps.length - 1];
  const ahead = final < 0;
  const tint = ahead ? color.accent : color.support;
  const label = `Acabas ${num(Math.abs(final))} s ${ahead ? "à frente" : "atrás"}`;
  return (
    <Svg width={width} height={(width * 170) / W} viewBox={`0 0 ${W} 170`} style={{ marginTop: top }} accessibilityLabel={label}>
      <SvgText x={0} y={12} fontSize={11} fontFamily="Inter_400Regular" fill={color.text2}>atrás</SvgText>
      <SvgText x={0} y={148} fontSize={11} fontFamily="Inter_400Regular" fill={color.text2}>à frente</SvgText>
      <Line x1={0} y1={MID} x2={W} y2={MID} stroke="#333E36" strokeWidth={1} />
      <G stroke={color.hairline}>
        {xs.slice(1, -1).map((x) => (
          <Line key={x} x1={x} y1={0} x2={x} y2={152} />
        ))}
      </G>
      <G key={d}>
        <AnimatedFill d={`${d} L${W} ${MID} Z`} fill={ahead ? color.accent : color.text2} opacity={ahead ? 0.14 : 0.12} />
        <Draw d={d} stroke={tint} />
        <Circle cx={xs[xs.length - 1] - 4} cy={ys[ys.length - 1]} r={4} fill={tint} />
      </G>
      {Array.from({ length: n }, (_, i) => (
        <SvgText key={i} x={((i + 0.5) * W) / n - 8} y={166} fontSize={11} fontWeight="600" fontFamily="Inter_600SemiBold" fill={sectorColor(i)}>
          {`S${i + 1}`}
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

/** Com quem comparas: o teu melhor por setor ou a melhor descida de um amigo nessa pista. */
type Compare = string;

export function RideScreen({ id }: { id: string }) {
  const ride = rideById(id);
  const { push, pop } = useNav();
  const { width } = useWindowDimensions();
  const top = useTopInset();
  const track = ride.trackId ? trackById(ride.trackId) : null;
  const [cmp, setCmp] = useState<Compare>("best");
  const [full, setFull] = useState(false);
  const [onlyTrack, setOnlyTrack] = useState(false);
  const mine = cmp === "best";
  const n = track?.sectors.length ?? 4;
  const rivals = track
    ? friends
        .map((f) => ({ f, run: friendRuns.filter((r) => r.who === f.id && r.trackId === track.id).sort((x, y) => x.time - y.time)[0] }))
        .filter((x) => x.run)
    : [];
  const rival = rivals.find((x) => x.f.id === cmp);
  // "O teu melhor": a tua melhor outra descida nessa pista (se ainda não há outra, o melhor por setor).
  const prev = rides
    .filter((r) => r.id !== ride.id && r.trackId === ride.trackId && r.trackTime !== null)
    .sort((a, b) => (a.trackTime as number) - (b.trackTime as number))[0];
  const other = rival ? rival.run.sectors : (prev?.sectorTimes ?? ride.sectorBest);
  const otherName = rival ? rival.f.short : "O teu melhor";
  const otherTotal = other.reduce((a, b) => a + b, 0);
  const mineTotal = ride.sectorTimes.reduce((a, b) => a + b, 0);
  const fastest = ride.speed.indexOf(Math.max(...ride.speed));
  const fastSector = Math.min(n - 1, Math.floor((fastest / ride.speed.length) * n)) + 1;
  const showFull = full && !onlyTrack;
  const time = showFull ? ride.totalTime : ride.trackTime ?? ride.totalTime;
  const total = Math.round((mineTotal - otherTotal) * 10) / 10;
  const deltas = ride.sectorTimes.map((t, i) => t - (ride.sectorBest[i] ?? t));

  return (
    <View style={kit.fill}>
      <Page back={false} padTop={false}>
        <Hero ride={ride} width={width} sectors={n} full={showFull} />
        <Rise i={2} style={{ paddingHorizontal: 16, paddingTop: 20 }}>
          <View style={styles.inline}>
            {track && <DifficultyMark level={track.difficulty} size={12} />}
            <T s={13} w="600">{ride.title}</T>
            <T s={13} c={color.text2}>· {ride.when.replace(" · ", ", ").replace(/^Ontem/, "ontem")}</T>
            <View style={{ marginLeft: "auto" }}>
              <Demo />
            </View>
          </View>
          {track && !onlyTrack && (
            <Seg
              value={full ? "full" : "track"}
              onChange={(v) => setFull(v === "full")}
              bg={color.surface}
              style={{ marginTop: 14 }}
              options={[
                { value: "track", label: "Só a pista" },
                { value: "full", label: "Volta toda" },
              ]}
            />
          )}
          <View style={styles.timeRow}>
            <View>
              <T s={12} c={color.text2}>{showFull ? "Volta toda" : track ? `${track.name} · tempo na pista` : "Tempo"}</T>
              <Animated.View key={showFull ? "f" : "t"} entering={FadeIn.duration(300)}>
                <T s={64} lh={66} w="800" ls={-0.05} num style={{ marginLeft: -2 }}>{clock(time, !showFull && ride.trackTime !== null)}</T>
              </Animated.View>
            </View>
            {track && !showFull && (
              <View style={{ alignItems: "flex-end", paddingBottom: 8 }}>
                <T s={20} w="800" num c={total < 0 ? timeColor.pb : total > 0 ? timeColor.slow : color.support}>{`${sign(total)} s`}</T>
                <T s={12} c={color.text2}>vs. {otherName.toLowerCase().startsWith("o teu") ? "o teu melhor" : otherName}</T>
              </View>
            )}
          </View>
          <View style={[styles.inline, { gap: 12, marginTop: 18 }]}>
            {(showFull
              ? [
                  [`${num(ride.distanceKm)} km`, "Distância"],
                  [`${Math.round(ride.movingTime / 60)} min`, "Em movimento"],
                  [`${Math.round(ride.maxSpeed)} km/h`, "Máxima"],
                ]
              : [
                  [`${Math.round(ride.avgSpeed)} km/h`, "Média"],
                  [`${Math.round(ride.maxSpeed)} km/h`, `Máxima · S${fastSector}`],
                  [`−${ride.dropM} m`, "Desnível"],
                ]
            ).map(([v, l]) => (
              <View key={l} style={{ flex: 1, gap: 2 }}>
                <T s={17} w="600" num>{v}</T>
                <T s={12} c={color.text2}>{l}</T>
              </View>
            ))}
          </View>
          {track && (
            <View style={{ marginTop: 6 }}>
              <ToggleRow label="Guardar só a pista (apaga a ligação)" on={onlyTrack} onChange={setOnlyTrack} last />
            </View>
          )}
        </Rise>

        {track && (
          <>
            <View style={[kit.pad, { paddingTop: 30 }]}>
              <H2>Comparar</H2>
              <Seg
                value={cmp}
                onChange={setCmp}
                bg={color.surface}
                style={{ marginTop: 14 }}
                options={[{ value: "best", label: "O teu melhor" }, ...rivals.map((x) => ({ value: x.f.id, label: x.f.short }))]}
              />
            </View>

            <View style={[kit.pad, { paddingTop: 22 }]}>
              <View style={styles.headRow}>
                <T s={12} w="600" c={color.text2} style={{ flex: 1 }}>Setor</T>
                <T s={12} w="600" c={color.text2} right style={{ width: 74 }}>Tu</T>
                <T s={12} w="600" c={color.text2} right style={{ width: 78 }} numberOfLines={1}>{cmp === "best" ? "Melhor" : otherName.split(" ")[0]}</T>
                <T s={12} w="600" c={color.text2} right style={{ width: 56 }}>Dif.</T>
              </View>
              {track.sectors.map((sct, i) => {
                const me = ride.sectorTimes[i] ?? 0;
                const ot = other[i] ?? 0;
                const pb = ride.sectorBest[i] ?? 0;
                const d = Math.round((me - ot) * 10) / 10;
                // Só a tua volta tem cor: roxo se foste o mais rápido dos dois,
                // verde se é o teu melhor pessoal, vermelho se não melhoraste.
                // O tempo com que comparas fica sempre em branco.
                const meBest = me <= ot;
                const meTint = meBest ? timeColor.best : me <= pb ? timeColor.pb : timeColor.slow;
                const otTint = color.text;
                return (
                  <Animated.View key={`${cmp}${sct.name}`} entering={FadeIn.delay(120 + i * 60)} style={[styles.secRow, kit.lineTop, i === track.sectors.length - 1 && kit.lineBottom]}>
                    <View style={{ width: 4, height: 30, borderRadius: 2, backgroundColor: sectorColor(i), marginRight: 10 }} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <T s={15} w="600">S{i + 1}</T>
                      <T s={12} c={color.text2} numberOfLines={1}>{sct.name}</T>
                    </View>
                    <T s={16} w="700" num right c={meTint} style={{ width: 74 }}>{clock(me, true)}</T>
                    <T s={15} w="600" num right c={otTint} style={{ width: 78 }}>{clock(ot, true)}</T>
                    <T s={14} w="700" num right c={d < 0 ? timeColor.pb : d > 0 ? timeColor.slow : color.text2} style={{ width: 56 }}>{sign(d)}</T>
                  </Animated.View>
                );
              })}
              <View style={styles.key}>
                <View style={styles.keyItem}>
                  <View style={[styles.dot, { backgroundColor: timeColor.best }]} />
                  <T s={12} c={color.text2}>Mais rápido</T>
                </View>
                <View style={styles.keyItem}>
                  <View style={[styles.dot, { backgroundColor: timeColor.pb }]} />
                  <T s={12} c={color.text2}>O teu melhor</T>
                </View>
                <View style={styles.keyItem}>
                  <View style={[styles.dot, { backgroundColor: timeColor.slow }]} />
                  <T s={12} c={color.text2}>Não melhoraste</T>
                </View>
              </View>
            </View>

            <View style={[kit.pad, { paddingTop: 30 }]}>
              <H2 right={<T s={13} c={color.text2}>ao longo da descida</T>}>Fantasma</H2>
              <T s={13} c={color.text2} style={{ marginTop: 4 }}>Contra {mine ? "o teu melhor" : otherName}</T>
              <GhostChart width={width - 32} me={ride.sectorTimes} other={other} />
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
  legend: { position: "absolute", left: 16, bottom: 14, flexDirection: "row", alignItems: "center", gap: 12, ...glassStyle(0.6), borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  secRow: { flexDirection: "row", alignItems: "center", height: 60 },
  headRow: { flexDirection: "row", alignItems: "center", paddingLeft: 14, paddingBottom: 8 },
  key: { flexDirection: "row", flexWrap: "wrap", gap: 16, marginTop: 12 },
  keyItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  ask: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 28, marginHorizontal: 16, paddingVertical: 14 },
  lou: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
});
