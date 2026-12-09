import { useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import { clock, elevationProfile, leaderboard, maxGrade, mudRisk, num, today, trackAccess, trackById, type Access, type Feature, type LeaderRow, type LeaderScope, type MudRisk, type Report } from "../data/demo";
import { coords, openDirections } from "../nav/directions";
import { stagger } from "../theme/motion";
import { color, difficulty, layout, radius, space } from "../theme/tokens";
import { ActionButton, simulate } from "../ui/ActionButton";
import { Button } from "../ui/Button";
import { AreaChart } from "../ui/Chart";
import { Badge, Chip, DemoTag, DifficultyDot, SectionHeader, Segmented } from "../ui/Controls";
import { Icon, type IconName } from "../ui/Icon";
import { StackScreen } from "../ui/Screen";
import { Sheet } from "../ui/Sheet";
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

const groundLabel = { seco: "Piso seco", húmido: "Piso húmido", lama: "Lama" } as const;
const riskTone: Record<MudRisk, { color: string; soft: string }> = {
  baixo: { color: color.success, soft: color.successSoft },
  médio: { color: color.warning, soft: color.warningSoft },
  alto: { color: color.danger, soft: color.dangerSoft },
};
const accessIcon: Record<Access["kind"], IconName> = { pedal: "bike", estrada: "mountain", empurrar: "people" };
const accessLabel: Record<Access["kind"], string> = { pedal: "A pedalar", estrada: "Pela estrada", empurrar: "A pé" };

/** Linha da classificação. A tua linha fica destacada e mostra a diferença para o 1.º. */
function LeaderLine({ row, leader, first }: { row: LeaderRow; leader: number; first: boolean }) {
  return (
    <View style={[styles.lead, !first && styles.topLine, row.me && styles.leadMe]}>
      <Txt variant="headline" tabular style={{ width: 24, color: row.pos === 1 ? color.warning : color.text2 }}>{row.pos}</Txt>
      <View style={styles.leadAvatar}>
        <Txt variant="footnote" style={{ fontWeight: "700" }}>{row.name[0]}</Txt>
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="headline">{row.me ? "Tu" : row.name}</Txt>
        <Txt variant="caption" tone="text3">{row.friend ? "Amigo · " : ""}{row.when}</Txt>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Txt variant="headline" tabular>{clock(row.time, true)}</Txt>
        {row.pos > 1 && <Txt variant="caption" tone="text3" tabular>+{num(row.time - leader)} s</Txt>}
      </View>
    </View>
  );
}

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
  const { width } = useWindowDimensions();
  const [reportOpen, setReportOpen] = useState(false);
  const [kind, setKind] = useState<Report["kind"]>("tree");
  const [sector, setSector] = useState(0);
  const inner = width - layout.gutter * 2;
  const profile = elevationProfile(track.points);
  const marks = track.sectors.slice(1).map((s) => s.from);
  const fractions = marks.map((m) => m / (track.points.length - 1));
  const [scope, setScope] = useState<LeaderScope>("geral");
  const board = leaderboard(track, scope);
  const top = board.slice(0, 5);
  const meRow = board.find((r) => r.me);
  const risk = mudRisk(track);
  const access = trackAccess[track.id];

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

            {/* Números: sem caixa, separados por linhas finas. */}
            <Animated.View entering={enter(1)} style={styles.stats}>
              {[
                ["Distância", `${num(track.lengthKm)} km`],
                ["Desnível", `−${track.dropM} m`],
                ["Incl. máx.", `${maxGrade(track)}%`],
                ["Recorde", clock(track.record.time, true)],
              ].map(([l, v], i) => (
                <View key={l} style={[styles.stat, i > 0 ? styles.statLine : { paddingLeft: 0 }]}>
                  <Txt variant="caption" tone="text2">{l}</Txt>
                  <Txt variant="headline" tabular>{v}</Txt>
                </View>
              ))}
            </Animated.View>

            {/* Condições de hoje: o que importa antes de subir. */}
            <Animated.View entering={enter(2)} style={{ gap: space.sm }}>
              <SectionHeader title="Condições" action="Relatar" onAction={() => setReportOpen(true)} />
              <View style={styles.today}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="headline">{groundLabel[today.ground]}</Txt>
                  <Txt variant="footnote" tone="text2">
                    {today.dryDays > 0 ? `Sem chuva há ${today.dryDays} dias` : "Choveu hoje"} · {today.tempC}°
                  </Txt>
                </View>
                <View style={[styles.risk, { backgroundColor: riskTone[risk].soft }]}>
                  <View style={[styles.riskDot, { backgroundColor: riskTone[risk].color }]} />
                  <Txt variant="footnote" style={{ fontWeight: "700", color: riskTone[risk].color }}>Lama: {risk}</Txt>
                </View>
              </View>
              {track.reports.map((r) => (
                <View key={r.text} style={[styles.row, !r.fresh && { opacity: 0.6 }]}>
                  <View style={[styles.reportIcon, { backgroundColor: r.kind === "ok" ? color.successSoft : color.warningSoft }]}>
                    <Icon name={reportIcon[r.kind]} size={17} tint={r.kind === "ok" ? color.success : color.warning} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Txt variant="footnote" tone="text3">
                      <Txt variant="footnote" style={{ fontWeight: "700", color: color.text }}>Setor {r.sector + 1}</Txt> · {r.by} · {r.ago}
                    </Txt>
                    <Txt variant="callout">{r.text}</Txt>
                    {!r.fresh && <Badge label="Pode já não estar atual" />}
                  </View>
                </View>
              ))}
              {!track.reports.length && (
                <Txt variant="footnote" tone="text2">Sem relatos nos últimos 7 dias.</Txt>
              )}
            </Animated.View>

            <Animated.View entering={enter(3)} style={{ gap: space.sm }}>
              <SectionHeader title="Perfil de altitude" />
              <AreaChart values={profile} width={inner} height={130} tint="#7FB6FF" format={(v) => `${Math.round(v)} m`} axisLabel={(f) => `${num(f * track.lengthKm, 2)} km`} markers={fractions} />
            </Animated.View>

            <Animated.View entering={enter(4)} style={{ gap: 2 }}>
              <SectionHeader title="Setores" />
              {track.sectors.map((s, i) => (
                <View key={s.name} style={[styles.row, i > 0 && styles.topLine]}>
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

            {/* Classificação: geral, amigos ou só esta semana. */}
            <Animated.View entering={enter(5)} style={{ gap: space.sm }}>
              <SectionHeader title="Classificação" />
              <Segmented
                value={scope}
                onChange={setScope}
                options={[
                  { value: "geral", label: "Geral" },
                  { value: "amigos", label: "Amigos" },
                  { value: "semana", label: "Esta semana" },
                ]}
              />
              <View>
                {top.map((r, i) => (
                  <LeaderLine key={`${scope}-${r.name}`} row={r} leader={board[0].time} first={i === 0} />
                ))}
                {meRow && !top.includes(meRow) && (
                  <>
                    <View style={styles.gap}><Txt variant="caption" tone="text3">⋯</Txt></View>
                    <LeaderLine row={meRow} leader={board[0].time} first={false} />
                  </>
                )}
                {!board.length && <Txt variant="footnote" tone="text2">Ninguém desceu esta semana.</Txt>}
              </View>
            </Animated.View>

            {/* Como chegar à partida. */}
            <Animated.View entering={enter(6)} style={{ gap: space.sm }}>
              <SectionHeader title="Acesso" />
              <View style={styles.row}>
                <View style={styles.reportIcon}>
                  <Icon name={accessIcon[access.kind]} size={17} tint={color.text} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt variant="headline">{accessLabel[access.kind]} · {num(access.climbKm)} km · +{access.climbM} m</Txt>
                  <Txt variant="callout" tone="text2">{access.text}</Txt>
                  <Txt variant="footnote" tone="text3">Estacionar: {access.parking}</Txt>
                  <Txt variant="footnote" tone="text3" tabular>Partida: {coords(track.points[0][0], track.points[0][1])}</Txt>
                </View>
              </View>
              <Button label="Direções para a partida" icon="distance" variant="secondary" onPress={() => openDirections(track.points[0][0], track.points[0][1])} />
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
  body: { paddingHorizontal: layout.gutter, gap: space.xxl, marginTop: -space.lg, paddingBottom: space.lg },
  inline: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  stats: { flexDirection: "row" },
  stat: { flex: 1, gap: 2, paddingLeft: 12 },
  statLine: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: color.hairlineStrong },
  today: { flexDirection: "row", alignItems: "center", gap: 12 },
  risk: { flexDirection: "row", alignItems: "center", gap: 6, height: 30, paddingHorizontal: 12, borderRadius: radius.pill },
  riskDot: { width: 7, height: 7, borderRadius: 4 },
  row: { flexDirection: "row", gap: 12, paddingVertical: 12 },
  sectorIdx: { width: 28, height: 28, borderRadius: 14, backgroundColor: color.surface2, alignItems: "center", justifyContent: "center" },
  features: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  feature: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, height: 26, borderRadius: radius.pill, backgroundColor: color.surface2 },
  reportIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: color.surface2 },
  topLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  lead: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 },
  leadMe: { backgroundColor: color.accentSoft, marginHorizontal: -10, paddingHorizontal: 10, borderRadius: radius.md, borderTopWidth: 0 },
  leadAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.surface3, alignItems: "center", justifyContent: "center" },
  gap: { alignItems: "center", paddingVertical: 2 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
