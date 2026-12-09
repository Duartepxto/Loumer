import { useState } from "react";
import { Image, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import { clock, elevationProfile, num, trackById, type Feature, type Report } from "../data/demo";
import { useNav } from "../nav/nav";
import { stagger } from "../theme/motion";
import { color, difficulty, layout, radius, space } from "../theme/tokens";
import { ActionButton, simulate } from "../ui/ActionButton";
import { Button } from "../ui/Button";
import { cardStyle } from "../ui/Cards";
import { AreaChart } from "../ui/Chart";
import { Badge, Chip, DemoTag, DifficultyDot, SectionHeader } from "../ui/Controls";
import { Icon, type IconName } from "../ui/Icon";
import { StackScreen } from "../ui/Screen";
import { Sheet } from "../ui/Sheet";
import { Tap } from "../ui/Tap";
import { TrackTile } from "../ui/Trace";
import { Txt } from "../ui/Txt";

const featureIcon: Record<Feature, IconName> = {
  Pedras: "rock",
  Raízes: "tree",
  Saltos: "bolt",
  "Curvas apertadas": "explore",
  Rápido: "speed",
  Técnico: "wrench",
  Drop: "descent",
  Lama: "alert",
};

const reportIcon: Record<Report["kind"], IconName> = { tree: "tree", mud: "alert", rock: "rock", ok: "check" };

const enter = (i: number) => FadeInDown.delay(200 + i * stagger * 1.6).duration(420);

const kinds = [
  { kind: "tree" as const, label: "Árvore caída" },
  { kind: "mud" as const, label: "Lama" },
  { kind: "rock" as const, label: "Pedras soltas" },
  { kind: "ok" as const, label: "Em boas condições" },
];

export function TrackScreen({ id }: { id: string }) {
  const track = trackById(id);
  const d = difficulty[track.difficulty];
  const { setTab } = useNav();
  const { width } = useWindowDimensions();
  const [reportOpen, setReportOpen] = useState(false);
  const [kind, setKind] = useState<Report["kind"]>("tree");
  const [sector, setSector] = useState(0);
  const inner = width - layout.gutter * 2;
  const profile = elevationProfile(track.points);
  const marks = track.sectors.slice(1).map((s) => s.from);
  const fractions = marks.map((m) => m / (track.points.length - 1));

  return (
    <StackScreen title={track.name} threshold={300} right={<DemoTag label="Demo" />}>
      {() => (
        <>
          <View style={{ height: 340 }}>
            <TrackTile points={track.points} width={width} height={340} sectorMarks={marks} delay={250} attribution={96} tint={d.color === "#E6E9EB" ? color.accent : d.color} />
            <LinearGradient colors={["rgba(10,13,15,0.7)", "rgba(10,13,15,0)"]} style={[StyleSheet.absoluteFill, { height: 120 }]} pointerEvents="none" />
            <LinearGradient colors={["rgba(10,13,15,0)", color.bg]} style={[StyleSheet.absoluteFill, { top: 250 }]} pointerEvents="none" />
          </View>

          <View style={styles.body}>
            <Animated.View entering={enter(0)} style={{ gap: 6 }}>
              <View style={styles.inline}>
                <DifficultyDot tint={d.color} />
                <Txt variant="footnote" tone="text2">{d.label} · {track.discipline} · {track.riders} riders</Txt>
              </View>
              <Txt variant="largeTitle">{track.name}</Txt>
            </Animated.View>

            <Animated.View entering={enter(1)} style={[cardStyle.card, styles.stats]}>
              {[
                ["Distância", `${num(track.lengthKm)} km`],
                ["Desnível", `−${track.dropM} m`],
                ["Duração", track.expected],
                ["Recorde", clock(track.record.time, true)],
              ].map(([l, v], i) => (
                <View key={l} style={[styles.stat, i > 0 && styles.statLine]}>
                  <Txt variant="caption" tone="text2">{l}</Txt>
                  <Txt variant="headline" tabular>{v}</Txt>
                </View>
              ))}
            </Animated.View>

            <Animated.View entering={enter(2)} style={[cardStyle.card, { padding: space.md, gap: space.sm }]}>
              <Txt variant="headline">Perfil de altitude</Txt>
              <AreaChart values={profile} width={inner - space.md * 2} height={130} tint="#7FB6FF" format={(v) => `${Math.round(v)} m`} axisLabel={(f) => `${num(f * track.lengthKm, 2)} km`} markers={fractions} />
            </Animated.View>

            <Animated.View entering={enter(3)} style={{ gap: space.sm }}>
              <SectionHeader title="Setores" />
              {track.sectors.map((s, i) => (
                <View key={s.name} style={[cardStyle.card, styles.sector]}>
                  <View style={styles.sectorIdx}>
                    <Txt variant="footnote" tabular style={{ fontWeight: "700" }}>{i + 1}</Txt>
                  </View>
                  <View style={{ flex: 1, gap: 8 }}>
                    <Txt variant="headline">{s.name}</Txt>
                    <View style={styles.features}>
                      {s.features.map((f) => (
                        <View key={f} style={styles.feature}>
                          <Icon name={featureIcon[f]} size={13} tint={color.text2} strokeWidth={2} />
                          <Txt variant="caption" tone="text2">{f}</Txt>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              ))}
            </Animated.View>

            <Animated.View entering={enter(4)} style={{ gap: space.sm }}>
              <SectionHeader title="Relatos recentes" action="Relatar" onAction={() => setReportOpen(true)} />
              {track.reports.length ? (
                track.reports.map((r) => (
                  <View key={r.text} style={[cardStyle.card, styles.report, !r.fresh && { opacity: 0.6 }]}>
                    <View style={[styles.reportIcon, { backgroundColor: r.kind === "ok" ? color.successSoft : color.warningSoft }]}>
                      <Icon name={reportIcon[r.kind]} size={18} tint={r.kind === "ok" ? color.success : color.warning} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={styles.inline}>
                        <Txt variant="footnote" style={{ fontWeight: "700" }}>Setor {r.sector + 1}</Txt>
                        <Txt variant="footnote" tone="text3">· {r.by} · {r.ago}</Txt>
                      </View>
                      <Txt variant="callout">{r.text}</Txt>
                      {!r.fresh && <Badge label="Pode já não estar atual" />}
                    </View>
                  </View>
                ))
              ) : (
                <View style={[cardStyle.card, styles.report]}>
                  <Txt variant="callout" tone="text2">Sem relatos nos últimos dias.</Txt>
                </View>
              )}
            </Animated.View>

            <Animated.View entering={enter(5)} style={{ gap: space.sm }}>
              <SectionHeader title="Clipes da pista" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {track.sectors.map((s, i) => (
                  <Tap key={s.name} style={styles.clip} accessibilityLabel={`Clipe do setor ${i + 1}`}>
                    <Image source={require("../../assets/home-hero.jpg")} style={[styles.clipImg, { left: -i * 60 }]} resizeMode="cover" />
                    <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.75)"]} style={StyleSheet.absoluteFill} />
                    <View style={styles.play}>
                      <Icon name="play" size={14} tint={color.text} />
                    </View>
                    <View style={styles.clipMeta}>
                      <Txt variant="caption">Setor {i + 1}</Txt>
                      <Txt variant="caption" tone="text2" tabular>0:{String(12 + i * 5).padStart(2, "0")}</Txt>
                    </View>
                  </Tap>
                ))}
              </ScrollView>
              <Txt variant="caption" tone="text3">Só a passagem pela pista, sem o resto do passeio.</Txt>
            </Animated.View>

            <Animated.View entering={enter(6)} style={{ gap: space.sm }}>
              <SectionHeader title="Classificação" />
              <View style={[cardStyle.card, { paddingVertical: 4 }]}>
                {[
                  { pos: 1, name: track.record.name, time: track.record.time },
                  { pos: 2, name: "Inês R.", time: track.record.time + 4.2 },
                  { pos: 3, name: "Duarte", time: track.record.time + 9.8, me: true },
                ].map((r, i) => (
                  <View key={r.pos} style={[styles.lead, i > 0 && styles.topLine, r.me && { backgroundColor: color.accentSoft }]}>
                    <Txt variant="headline" tabular style={{ width: 22, color: r.pos === 1 ? color.warning : color.text2 }}>{r.pos}</Txt>
                    <View style={styles.leadAvatar}>
                      <Txt variant="footnote" style={{ fontWeight: "700" }}>{r.name[0]}</Txt>
                    </View>
                    <Txt variant="headline" style={{ flex: 1 }}>{r.me ? "Tu" : r.name}</Txt>
                    <Txt variant="headline" tabular>{clock(r.time, true)}</Txt>
                  </View>
                ))}
              </View>
            </Animated.View>

            <Animated.View entering={enter(7)} style={{ marginTop: space.sm }}>
              <Button label="Gravar nesta pista" icon="record" size="lg" onPress={() => setTab("record")} />
            </Animated.View>
          </View>

          <Sheet visible={reportOpen} onClose={() => setReportOpen(false)}>
            <View style={{ gap: space.lg }}>
              <View style={{ gap: 4 }}>
                <Txt variant="title2">Relatar condição</Txt>
                <Txt variant="callout" tone="text2">Ajuda quem vai descer a seguir. Os relatos deixam de contar como recentes ao fim de 7 dias.</Txt>
              </View>
              <View style={styles.wrap}>
                {kinds.map((k) => (
                  <Chip key={k.kind} label={k.label} icon={reportIcon[k.kind]} selected={kind === k.kind} onPress={() => setKind(k.kind)} />
                ))}
              </View>
              <View style={{ gap: 8 }}>
                <Txt variant="subhead" tone="text2">Onde?</Txt>
                <View style={styles.wrap}>
                  {track.sectors.map((s, i) => (
                    <Chip key={s.name} label={`${i + 1} · ${s.name}`} selected={sector === i} onPress={() => setSector(i)} />
                  ))}
                </View>
              </View>
              <Animated.View entering={FadeIn}>
                <ActionButton
                  label="Publicar relato"
                  icon="check"
                  steps={["A anexar localização…", "A guardar relato…"]}
                  task={simulate(2, { ms: 700 })}
                  successLabel="Guardado neste telemóvel"
                  resetAfter={null}
                  onSuccess={() => setTimeout(() => setReportOpen(false), 1300)}
                />
              </Animated.View>
              <Txt variant="caption" tone="text3" align="center">
                Demonstração: ainda não há partilha entre utilizadores.
              </Txt>
            </View>
          </Sheet>
        </>
      )}
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: layout.gutter, gap: space.xl, marginTop: -space.lg },
  inline: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  stats: { flexDirection: "row", paddingVertical: space.md },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statLine: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: color.hairline },
  sector: { flexDirection: "row", gap: 12, padding: space.md },
  sectorIdx: { width: 28, height: 28, borderRadius: 14, backgroundColor: color.surface2, alignItems: "center", justifyContent: "center" },
  features: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  feature: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, height: 26, borderRadius: radius.pill, backgroundColor: color.surface2 },
  report: { flexDirection: "row", gap: 12, padding: space.md },
  reportIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  clip: { width: 132, height: 180, borderRadius: radius.lg, overflow: "hidden", backgroundColor: color.surface },
  clipImg: { position: "absolute", top: 0, height: 180, width: 300 },
  play: { position: "absolute", top: 10, right: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" },
  clipMeta: { position: "absolute", left: 10, right: 10, bottom: 10, flexDirection: "row", justifyContent: "space-between" },
  topLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  lead: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: space.md, paddingVertical: 12, borderLeftWidth: 0 },
  leadAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: color.surface3, alignItems: "center", justifyContent: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
