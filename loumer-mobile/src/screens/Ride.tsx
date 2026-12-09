import { useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Extrapolation,
  FadeIn,
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { bike, clock, delta, num, rideById, trackById } from "../data/demo";
import { useNav } from "../nav/nav";
import { stagger } from "../theme/motion";
import { color, difficulty, layout, radius, space } from "../theme/tokens";
import { ActionButton, simulate } from "../ui/ActionButton";
import { Button } from "../ui/Button";
import { RideDelta, cardStyle } from "../ui/Cards";
import { AreaChart } from "../ui/Chart";
import { Badge, DemoTag, Segmented, SectionHeader } from "../ui/Controls";
import { Icon } from "../ui/Icon";
import { CountUp } from "../ui/RollingNumber";
import { StackScreen } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { TrackTile } from "../ui/Trace";
import { Txt } from "../ui/Txt";

const HERO = 340;

function Hero({ scrollY, children }: { scrollY: SharedValue<number>; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [-200, 0, HERO], [-100, 0, HERO * 0.4], Extrapolation.CLAMP) },
      { scale: interpolate(scrollY.value, [-200, 0], [1.3, 1], Extrapolation.CLAMP) },
    ],
  }));
  return (
    <View style={{ height: HERO, overflow: "hidden" }}>
      <Animated.View style={style}>{children}</Animated.View>
      <LinearGradient colors={["rgba(10,13,15,0.7)", "rgba(10,13,15,0)"]} style={[StyleSheet.absoluteFill, { height: 120 }]} pointerEvents="none" />
      <LinearGradient colors={["rgba(10,13,15,0)", color.bg]} style={[StyleSheet.absoluteFill, { top: HERO - 90 }]} pointerEvents="none" />
    </View>
  );
}

const enter = (i: number) => FadeInDown.delay(220 + i * stagger * 1.6).duration(420);

export function RideScreen({ id }: { id: string }) {
  const ride = rideById(id);
  const track = ride.trackId ? trackById(ride.trackId) : null;
  const { push } = useNav();
  const { width } = useWindowDimensions();
  const [chart, setChart] = useState<"speed" | "altitude">("speed");
  const inner = width - layout.gutter * 2;

  const marks = track ? track.sectors.slice(1).map((s) => s.from) : [];
  const fractions = track ? track.sectors.slice(1).map((s) => s.from / (track.points.length - 1)) : [];
  const maxSector = Math.max(...ride.sectorTimes, ...ride.sectorBest, 1);

  return (
    <StackScreen title={ride.title} threshold={HERO - 60} right={<DemoTag label="Demo" />}>
      {(scrollY) => (
        <>
          <Hero scrollY={scrollY}>
            <TrackTile points={ride.points} width={width} height={HERO + 40} sectorMarks={marks} delay={250} attribution={56} />
          </Hero>

          <View style={styles.body}>
            <Animated.View entering={enter(0)} style={{ gap: 6 }}>
              <Txt variant="footnote" tone="text2">{ride.when}</Txt>
              <Txt variant="largeTitle">{ride.title}</Txt>
              <View style={styles.inline}>
                <RideDelta ride={ride} />
                {track && <Badge label={`${difficulty[track.difficulty].label} · ${track.discipline}`} />}
              </View>
            </Animated.View>

            {/* Os três tempos, separados como pedido. */}
            <Animated.View entering={enter(1)} style={styles.times}>
              <View style={styles.timeMain}>
                <Txt variant="caption" tone="accent">{ride.trackTime !== null ? "TEMPO NA PISTA" : "TEMPO TOTAL"}</Txt>
                <Txt variant="displaySm" tabular>{clock(ride.trackTime ?? ride.totalTime, ride.trackTime !== null)}</Txt>
              </View>
              <View style={styles.timeRow}>
                <View style={styles.timeCell}>
                  <Icon name="activity" size={16} tint={color.text2} />
                  <View>
                    <Txt variant="caption" tone="text2">Em movimento</Txt>
                    <Txt variant="headline" tabular>{clock(ride.movingTime)}</Txt>
                  </View>
                </View>
                <View style={styles.timeCell}>
                  <Icon name="clock" size={16} tint={color.text2} />
                  <View>
                    <Txt variant="caption" tone="text2">Gravação total</Txt>
                    <Txt variant="headline" tabular>{clock(ride.totalTime)}</Txt>
                  </View>
                </View>
              </View>
              <Txt variant="caption" tone="text3">
                {ride.trackTime !== null
                  ? "O tempo na pista conta só entre a partida e a meta. O que gravaste antes e depois não entra."
                  : "Sem pista reconhecida. Podes criar uma a partir desta gravação."}
              </Txt>
            </Animated.View>

            <Animated.View entering={enter(2)} style={styles.grid}>
              {[
                { label: "Distância", to: ride.distanceKm, d: 1, unit: "km" },
                { label: "Desnível", to: ride.dropM, d: 0, unit: "m", prefix: "−" },
                { label: "Vel. máxima", to: ride.maxSpeed, d: 1, unit: "km/h" },
                { label: "Vel. média", to: ride.avgSpeed, d: 1, unit: "km/h" },
              ].map((m, i) => (
                <View key={m.label} style={[styles.metric, i % 2 === 1 && styles.metricRight, i > 1 && styles.metricBottom]}>
                  <Txt variant="caption" tone="text2">{m.label}</Txt>
                  <View style={styles.inlineBase}>
                    <CountUp to={m.to} decimals={m.d} delay={300 + i * 80} format={m.prefix ? (n) => `${m.prefix}${Math.round(n)}` : undefined} />
                    <Txt variant="footnote" tone="text2">{m.unit}</Txt>
                  </View>
                </View>
              ))}
            </Animated.View>

            <Animated.View entering={enter(3)} style={styles.chartCard}>
              <View style={styles.chartHead}>
                <Txt variant="headline">{chart === "speed" ? "Velocidade" : "Altitude"}</Txt>
                <Segmented
                  style={{ width: 180 }}
                  value={chart}
                  onChange={setChart}
                  options={[
                    { value: "speed", label: "Velocidade" },
                    { value: "altitude", label: "Altitude" },
                  ]}
                />
              </View>
              <Animated.View key={chart} entering={FadeIn.duration(250)}>
                <AreaChart
                  values={chart === "speed" ? ride.speed : ride.altitude}
                  width={inner}
                  height={160}
                  tint={chart === "speed" ? color.accent : "#7FB6FF"}
                  format={(v) => (chart === "speed" ? `${num(v)} km/h` : `${Math.round(v)} m`)}
                  axisLabel={(f) => `${num(f * ride.distanceKm, 2)} km`}
                  markers={fractions}
                />
              </Animated.View>
              <Txt variant="caption" tone="text3">Arrasta no gráfico para ler os valores. As linhas marcam os setores.</Txt>
            </Animated.View>

            {track && ride.sectorTimes.length > 0 && (
              <Animated.View entering={enter(4)} style={{ gap: space.sm }}>
                <SectionHeader title="Setores" />
                <View style={[cardStyle.card, { paddingVertical: 4 }]}>
                  {track.sectors.map((s, i) => {
                    const t = ride.sectorTimes[i];
                    const b = ride.sectorBest[i];
                    const diff = Math.round((t - b) * 10) / 10;
                    return (
                      <View key={s.name} style={[styles.sector, i > 0 && styles.sectorLine]}>
                        <View style={styles.sectorIdx}>
                          <Txt variant="footnote" tabular style={{ fontWeight: "700" }}>{i + 1}</Txt>
                        </View>
                        <View style={{ flex: 1, gap: 6 }}>
                          <View style={styles.sectorTop}>
                            <Txt variant="headline" numberOfLines={1} style={{ flex: 1 }}>{s.name}</Txt>
                            <Txt variant="headline" tabular>{clock(t, true)}</Txt>
                          </View>
                          <View style={styles.sectorBarTrack}>
                            <Animated.View
                              entering={FadeIn.delay(500 + i * 90)}
                              style={[styles.sectorBar, { width: `${(t / maxSector) * 100}%`, backgroundColor: diff <= 0 ? color.success : color.surface3 }]}
                            />
                            <View style={[styles.bestMark, { left: `${(b / maxSector) * 100}%` }]} />
                          </View>
                          <View style={styles.sectorTop}>
                            <Txt variant="caption" tone="text3" style={{ flex: 1 }}>{s.features.join(" · ")}</Txt>
                            <Txt variant="caption" tabular style={{ color: diff <= 0 ? color.success : color.danger }}>
                              {delta(diff)}
                            </Txt>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
                <Txt variant="caption" tone="text3">A marca branca é o teu melhor tempo em cada setor.</Txt>
              </Animated.View>
            )}

            {!track && (
              <Animated.View entering={enter(4)} style={[cardStyle.card, styles.create]}>
                <Icon name="flag" size={22} tint={color.accent} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="headline">Criar pista desta gravação</Txt>
                  <Txt variant="footnote" tone="text2">Marca a partida, a meta e os setores com pinos no mapa.</Txt>
                </View>
                <Badge label="Em breve" />
              </Animated.View>
            )}

            <Animated.View entering={enter(5)} style={{ gap: space.sm }}>
              <SectionHeader title="Bicicleta" />
              <Tap onPress={() => push({ name: "setup" })} style={[cardStyle.card, styles.bikeRow]}>
                <Animated.Image source={require("../../assets/bike-bronze.png")} style={styles.bikeImg} resizeMode="contain" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="headline">{bike.name}</Txt>
                  <Txt variant="footnote" tone="text2" tabular>
                    {bike.setup.frontPsi} / {bike.setup.rearPsi} psi · SAG {bike.setup.shockSag}%
                  </Txt>
                </View>
                <Icon name="chevronRight" size={16} tint={color.text3} strokeWidth={2.2} />
              </Tap>
            </Animated.View>

            <Animated.View entering={enter(6)} style={{ gap: 10, marginTop: space.sm }}>
              <ActionButton
                label="Partilhar descida"
                icon="share"
                steps={["A preparar imagem…", "A esconder início e fim do percurso…", "A criar cartão…"]}
                task={simulate(3, { ms: 800 })}
                successLabel="Pronto a partilhar"
              />
              {track && (
                <Button label={`Ver ${track.name}`} variant="secondary" size="lg" icon="explore" onPress={() => push({ name: "track", id: track.id })} />
              )}
              <Txt variant="caption" tone="text3" align="center">
                Por privacidade, os primeiros e últimos 200 m não aparecem no cartão.
              </Txt>
            </Animated.View>
          </View>
        </>
      )}
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: layout.gutter, gap: space.xl, marginTop: -space.lg },
  inline: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  inlineBase: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  times: { gap: space.md },
  timeMain: { gap: 0 },
  timeRow: { flexDirection: "row", gap: space.md, paddingVertical: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.hairlineStrong },
  timeCell: { flex: 1, flexDirection: "row", gap: 10, alignItems: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  metric: { width: "50%", paddingVertical: space.md, paddingRight: space.md, gap: 4 },
  metricRight: { paddingLeft: space.md, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: color.hairlineStrong },
  metricBottom: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairlineStrong },
  chartCard: { gap: space.sm },
  chartHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  sector: { flexDirection: "row", gap: 12, padding: space.md, alignItems: "flex-start" },
  sectorLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  sectorIdx: { width: 28, height: 28, borderRadius: 14, backgroundColor: color.surface2, alignItems: "center", justifyContent: "center" },
  sectorTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectorBarTrack: { height: 6, borderRadius: 3, backgroundColor: color.surface2 },
  sectorBar: { height: 6, borderRadius: 3 },
  bestMark: { position: "absolute", top: -3, width: 2.5, height: 12, borderRadius: 1, backgroundColor: color.text, marginLeft: -1 },
  create: { flexDirection: "row", alignItems: "center", gap: 12, padding: space.md },
  bikeRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: space.sm, paddingRight: space.md },
  bikeImg: { width: 88, height: 52 },
});
