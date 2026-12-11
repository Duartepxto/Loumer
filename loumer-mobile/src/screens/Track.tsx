import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import { trackExtras, type Board } from "../data/design";
import { clock, num, rides, trackById, trackGround, type LeaderScope, type Track } from "../data/demo";
import { openDirections } from "../nav/directions";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color, difficulty } from "../theme/tokens";
import { Seg } from "../ui/Design";
import { DifficultyMark } from "../ui/DifficultyMark";
import { Avatar, Demo, H2, Ico, Page, ProTag, Rise, Round, Row, T, Toast, styles as kit } from "../ui/Kit";
import { MapTiles } from "../ui/MapTiles";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { DrawPath, regionFor } from "../ui/Trace";
import { METERS_PER_UNIT } from "../data/terrain";
import { sectorColor, timeColor } from "../theme/sectors";
import { useMyRides } from "../state/myRides";
import { whenLabel } from "../state/myRidesShared";
import { removeTrack, useTracksVersion } from "../state/userTracks";
import { FRESH_MS, agoLabel, reportsFor, useReports } from "../state/reports";

const HERO = 366;
const groundTint = { Seco: color.success, Húmido: color.accent, Lama: color.mud } as const;
const groundFem = { Seco: "Seca", Húmido: "Húmida", Lama: "Lama" } as const;

/** Mapa do topo: o traçado desenha-se, com os pontos dos setores, a partida e a meta. */
function Hero({ track, width }: { track: Track; width: number }) {
  const region = useMemo(() => regionFor(track.points, width / HERO, 0.22), [track.points, width]);
  const k = region.w / width;
  const pts = track.points;
  const marks = track.sectors.slice(1).map((s) => pts[s.from]);
  const labels = track.sectors.map((s) => pts[Math.round((s.from + s.to) / 2)]);
  const start = pts[0];
  const end = pts[pts.length - 1];
  return (
    <View style={{ height: HERO, backgroundColor: color.mapBg, overflow: "hidden" }}>
      <MapTiles x={region.x} y={region.y} w={region.w} h={region.h} scale={width / region.w} veil={0.12} />
      <Svg width={width} height={HERO} viewBox={`${region.x} ${region.y} ${region.w} ${region.h}`} style={StyleSheet.absoluteFill} accessibilityLabel={`Traçado da ${track.name} no mapa`}>
        <DrawPath points={pts} tint={color.bg} width={11 * k} ms={1400} delay={150} />
        <DrawPath points={pts} tint={color.text} width={5.5 * k} ms={1400} delay={150} />
        {marks.map((p, i) => (
          <Circle key={i} cx={p[0]} cy={p[1]} r={3 * k} fill={color.bg} stroke={color.text} strokeWidth={2 * k} />
        ))}
        <Circle cx={start[0]} cy={start[1]} r={8 * k} fill={color.bg} stroke={color.text} strokeWidth={3 * k} />
        <Circle cx={end[0]} cy={end[1]} r={8 * k} fill={color.text} stroke={color.bg} strokeWidth={3 * k} />
        {labels.map((p, i) => (
          <G key={i}>
            <SvgText x={p[0] + 9 * k} y={p[1] - 4 * k} fontSize={10 * k} fontWeight="700" fontFamily="Inter_700Bold" stroke={color.bg} strokeWidth={3 * k} fill={color.bg}>
              S{i + 1}
            </SvgText>
            <SvgText x={p[0] + 9 * k} y={p[1] - 4 * k} fontSize={10 * k} fontWeight="700" fontFamily="Inter_700Bold" fill={color.support}>
              S{i + 1}
            </SvgText>
          </G>
        ))}
      </Svg>
    </View>
  );
}

/** Barras do risco de lama: 5 traços, os acesos crescem da esquerda. */
function MudBars({ level }: { level: number }) {
  const g = useSharedValue(0);
  useEffect(() => {
    g.value = withDelay(800, withTiming(1, { duration: 600, easing: designEase }));
  }, [g]);
  const grow = useAnimatedStyle(() => ({ transform: [{ scaleX: g.value }] }));
  const tint = level <= 1 ? color.success : level <= 3 ? color.accent : color.mud;
  return (
    <View style={{ flexDirection: "row", gap: 4 }} accessibilityLabel={`Risco de lama ${level <= 1 ? "baixo" : level <= 3 ? "médio" : "alto"}, ${level} em 5`}>
      {[0, 1, 2, 3, 4].map((i) =>
        i < level ? (
          <Animated.View key={i} style={[styles.bar, { backgroundColor: tint, transformOrigin: "left" }, grow]} />
        ) : (
          <View key={i} style={[styles.bar, { backgroundColor: color.surface3 }]} />
        ),
      )}
    </View>
  );
}

/** Perfil de altitude do design, desenhado à largura do ecrã, com o setor mais inclinado a amarelo. */
function Profile({ width, steep }: { width: number; steep: { sector: number; grade: number } }) {
  const h = (width * 150) / 358;
  const line = "M0 18 C30 22 50 30 80 36 S120 44 150 52 S190 70 215 88 S250 104 270 108 S310 114 358 120";
  const steepD = "M150 52 S190 70 215 88 S250 104 270 108";
  const xs = [34, 108, 204, 306];
  return (
    <Svg width={width} height={h} viewBox="0 0 358 150" style={{ marginTop: 16 }} accessibilityLabel="Perfil de altitude, mais inclinado no setor 3">
      <G stroke={color.hairline} strokeWidth={1}>
        {[20, 70, 120].map((y) => (
          <Line key={y} x1={0} y1={y} x2={358} y2={y} />
        ))}
      </G>
      <Path d={`${line} L358 130 L0 130 Z`} fill="#19201B" />
      <AnimatedLine d={line} />
      <Path d={steepD} fill="none" stroke={color.accent} strokeWidth={2.5} />
      <G stroke="#333E36" strokeDasharray="2 3">
        {[80, 150, 270].map((x) => (
          <Line key={x} x1={x} y1={0} x2={x} y2={130} />
        ))}
      </G>
      {xs.map((x, i) => (
        <SvgText key={i} x={x} y={146} fontSize={11} fontWeight="600" fontFamily="Inter_600SemiBold" fill={i === steep.sector ? color.accent : color.text2}>
          {i === steep.sector ? `S${i + 1} · ${steep.grade}%` : `S${i + 1}`}
        </SvgText>
      ))}
    </Svg>
  );
}

const APath = Animated.createAnimatedComponent(Path);
function AnimatedLine({ d }: { d: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(300, withTiming(1, { duration: 1400, easing: designEase }));
  }, [p]);
  return <APath d={d} fill="none" stroke={color.text} strokeWidth={2} strokeDasharray="400 400" animatedProps={useAnimatedPropsDash(p)} />;
}
function useAnimatedPropsDash(p: SharedValue<number>) {
  return useAnimatedProps(() => ({ strokeDashoffset: 400 * (1 - p.value) }));
}

/** Linha da classificação. A tua fica num fundo mais claro, a ocupar a largura toda. */
function BoardRow({ r, i, onPress }: { r: Exclude<Board, "sep">; i: number; onPress: () => void }) {
  const me = !!r.me;
  return (
    <Animated.View entering={rise(i)}>
      <Tap
        onPress={onPress}
        scaleTo={0.99}
        feedback="select"
        style={[
          styles.lead,
          { height: me ? 60 : 56 },
          i > 0 && !me && kit.lineTop,
          me && { backgroundColor: color.surface, marginHorizontal: -16, paddingHorizontal: 16 },
        ]}
      >
        <T s={15} w="700" num c={r.rank === "1" ? color.accent : me ? color.text : color.text2} style={{ width: 22 }}>
          {r.rank}
        </T>
        <Avatar ini={r.ini} me={me} />
        <View style={{ flex: 1 }}>
          <T s={15} w="600">{r.name}</T>
          <T s={12} num c={me ? color.accent : color.text2}>{r.sub}</T>
        </View>
        <T s={16} w="700" num>{r.time}</T>
      </Tap>
    </Animated.View>
  );
}

/** Pista nova, sem tempos: a classificação fica por preencher e o convite é ser o primeiro. */
function NoTimes({ track }: { track: Track }) {
  const d = difficulty[track.difficulty];
  const ghost = [50, 42, 34, 26];
  return (
    <Page right={<Demo />} backBg="transparent" footer={
      <Rise i={5}>
        <Tap onPress={() => openDirections(track.points[0][0], track.points[0][1])} scaleTo={0.96} style={styles.ghostBtn}>
          <T s={16} w="600">Como chegar à partida</T>
        </Tap>
      </Rise>
    }>
      <View style={kit.pad}>
        <Rise style={styles.inline}>
          <DifficultyMark level={track.difficulty} size={12} />
          <T s={14} c={color.text2}>{d.short} · {track.discipline.toLowerCase()} · {track.zone}</T>
        </Rise>
        <Rise i={1}>
          <T s={34} w="800" ls={-0.035} style={{ marginTop: 6 }}>{track.name}</T>
        </Rise>
        <Rise i={2} style={styles.grid3}>
          {[[`${num(track.lengthKm)} km`, "Distância"], [`−${track.dropM} m`, "Desnível"], ["—", "Recorde"]].map(([v, l], i) => (
            <View key={l} style={{ flex: 1, gap: 2 }}>
              <T s={22} w="800" num c={i === 2 ? color.text2 : color.text}>{v}</T>
              <T s={12} c={color.text2}>{l}</T>
            </View>
          ))}
        </Rise>
        <Rise i={3}>
          <H2 style={{ marginTop: 30 }}>Classificação</H2>
        </Rise>
        <Rise i={4} style={{ marginTop: 10 }}>
          {ghost.map((w, i) => (
            <View key={i} style={[styles.lead, { height: 56 }, i > 0 && { borderTopWidth: 1, borderTopColor: color.surface }]}>
              <T s={15} w="700" num c={i === 0 ? color.accent : "#2B352E"} style={{ width: 22 }}>{i + 1}</T>
              <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderStyle: "dashed", borderColor: i === 0 ? color.accent : "#2B352E" }} />
              <View style={{ flex: 1 }}>
                <View style={{ height: 10, borderRadius: 5, backgroundColor: color.surface, width: `${w * 2}%`, maxWidth: "100%" }} />
              </View>
              <T s={16} w="700" num c="#2B352E">–:––,–</T>
            </View>
          ))}
        </Rise>
        <Rise i={5} style={{ alignItems: "center", marginTop: 22 }}>
          <Ico n="trophy" size={28} c={color.accent} />
          <T s={20} w="800" center style={{ marginTop: 10 }}>Ainda ninguém tem tempo aqui</T>
          <T s={15} lh={22} c={color.support} center style={{ marginTop: 6 }}>A primeira descida fica com a coroa. Pista nova, aberta em novembro.</T>
        </Rise>
      </View>
    </Page>
  );
}

/** Os teus relatos desta pista (guardados no telemóvel), com o link para reportar. */
function MyReports({ trackId }: { trackId: string }) {
  const { push } = useNav();
  const mine = reportsFor(useReports(), trackId).slice(0, 4);
  return (
    <>
      {mine.map((r) => (
        <Row
          key={r.id}
          style={kit.lineTop}
          icon={<View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: groundTint[r.ground] }} />}
          title={[r.ground, ...r.tags].join(" · ")}
          sub={`O teu relato · ${r.where === "Toda" ? "toda a pista" : r.where} · ${agoLabel(r.at)}`}
        />
      ))}
      <Tap onPress={() => push({ name: "report", id: trackId, modal: true })} scaleTo={0.98} feedback="select" style={[styles.link, kit.lineTop]}>
        <T s={15} w="600" c={color.accent}>Reportar condição</T>
      </Tap>
    </>
  );
}

/**
 * Pista criada por ti: sem exemplos nem classificação de outros. Mostra o traçado, os números,
 * o teu melhor, os setores e as tuas descidas nela.
 */
function MineTrack({ track }: { track: Track }) {
  const { push, pop } = useNav();
  const top = useTopInset();
  const { width } = useWindowDimensions();
  const all = useMyRides();
  const [confirm, setConfirm] = useState(false);
  const d = difficulty[track.difficulty];
  const runs = all.flatMap((r) => r.runs.filter((x) => x.trackId === track.id && !x.manual).map((run) => ({ ride: r, run }))).sort((x, y) => x.run.time - y.run.time);
  const best = runs[0]?.run;
  const cum = [0];
  for (let i = 1; i < track.points.length; i++) cum.push(cum[i - 1] + Math.hypot(track.points[i][0] - track.points[i - 1][0], track.points[i][1] - track.points[i - 1][1]) * METERS_PER_UNIT);
  const grade = track.lengthKm > 0 ? Math.round((track.dropM / (track.lengthKm * 1000)) * 100) : 0;
  return (
    <View style={kit.fill}>
    <Page back={false} padTop={false}>
      <Hero track={track} width={width} />
      <Rise i={2} style={styles.header}>
        <View style={styles.inline}>
          <DifficultyMark level={track.difficulty} size={12} />
          <T s={13} w="600">{d.short}</T>
          <T s={13} w="600" c={color.text2}>· {track.discipline} · {track.zone}</T>
          <T s={12} w="700" c={color.accent} style={{ marginLeft: "auto" }}>CRIADA POR TI</T>
        </View>
        <T s={34} w="800" ls={-0.035} lh={36} accessibilityRole="header">{track.name}</T>
      </Rise>
      <Rise i={3} style={[styles.grid3, kit.pad, { marginTop: 22 }]}>
        {[[num(track.lengthKm), " km", "Distância"], [`−${track.dropM}`, " m", "Desnível"], [String(grade), " %", "Inclinação média"]].map(([v, u, l]) => (
          <View key={l} style={{ flex: 1, gap: 2 }}>
            <T s={26} w="800" ls={-0.03} num>
              {v}
              <T s={15} w="600" c={color.text2}>{u}</T>
            </T>
            <T s={12} c={color.text2}>{l}</T>
          </View>
        ))}
      </Rise>
      <Rise i={4} style={[kit.pad, { marginTop: 20 }]}>
        <Row h={54} icon={<Ico n="trophy" c={color.accent} />} title="O teu melhor" right={<T s={17} w="700" num>{best ? clock(best.time, true) : "—"}</T>} style={kit.lineTop} last />
      </Rise>
      <View style={[kit.pad, { paddingTop: 30 }]}>
        <H2>Setores</H2>
        {track.sectors.map((sec, i) => {
          const mine = runs.length ? Math.min(...runs.map((x) => x.run.sectors[i] ?? Infinity)) : null;
          return (
            <View key={i} style={[styles.secRow, kit.lineTop, i === track.sectors.length - 1 && kit.lineBottom]}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: sectorColor(i), marginRight: 12 }} />
              <View style={{ flex: 1, gap: 1 }}>
                <T s={15} w="600">S{i + 1}</T>
                <T s={12} c={color.text2}>{Math.round((cum[sec.to] - cum[sec.from]) / 10) * 10} m</T>
              </View>
              <T s={15} w="600" num right style={{ width: 80 }}>{mine !== null && mine < Infinity ? clock(mine, true) : "—"}</T>
            </View>
          );
        })}
      </View>
      <View style={[kit.pad, { paddingTop: 30 }]}>
        <H2>Condições</H2>
        <View style={{ marginTop: 10 }}>
          <MyReports trackId={track.id} />
        </View>
      </View>
      <View style={[kit.pad, { paddingTop: 30 }]}>
        <H2>As tuas descidas</H2>
        {runs.length === 0 ? (
          <T s={15} lh={21} c={color.support} style={{ marginTop: 10 }}>Ainda nenhuma passou pela partida, por todos os setores e pela meta.</T>
        ) : (
          runs.map(({ ride, run }, i) => (
            <Row key={`${ride.id}-${run.started}`} style={kit.lineTop} last={i === runs.length - 1} onPress={() => push({ name: "myRide", id: String(ride.id) })} title={whenLabel(run.started)} sub={i === 0 ? "O teu melhor" : `+${num(run.time - runs[0].run.time, 1)} s`} right={<T s={16} w="700" num c={i === 0 ? timeColor.pb : color.text}>{clock(run.time, true)}</T>} />
          ))
        )}
      </View>
      <View style={[kit.pad, { paddingTop: 30, gap: 12, paddingBottom: 130 }]}>
        <Tap onPress={() => openDirections(track.points[0][0], track.points[0][1])} scaleTo={0.96} style={styles.ghostBtn}>
          <T s={16} w="600">Como chegar à partida</T>
        </Tap>
        <Tap
          onPress={() => {
            if (!confirm) return setConfirm(true);
            removeTrack(track.id);
            pop();
          }}
          scaleTo={0.97}
          feedback={confirm ? "heavy" : "light"}
          style={[styles.ghostBtn, confirm && { backgroundColor: "rgba(230,90,70,0.16)" }]}
          accessibilityLabel={confirm ? "Confirmar apagar pista" : "Apagar pista"}
        >
          <T s={15} w="700" c={confirm ? "#F08A78" : color.text2}>{confirm ? "Toca outra vez para apagar a pista" : "Apagar pista"}</T>
        </Tap>
      </View>
    </Page>
      <View pointerEvents="box-none" style={[kit.bar, { top: top + 10 }]}>
        <BackBtn />
      </View>
    </View>
  );
}

export function TrackScreen({ id }: { id: string }) {
  useTracksVersion();
  const track = trackById(id);
  if (track.mine) return <MineTrack track={track} />;
  if (!track.record) return <NoTimes track={track} />;
  return <TrackPage track={track} />;
}

function TrackPage({ track }: { track: Track }) {
  const { push } = useNav();
  const { width } = useWindowDimensions();
  const top = useTopInset();
  const x = trackExtras(track);
  const d = difficulty[track.difficulty];
  const [scope, setScope] = useState<LeaderScope>("geral");
  const fresh = reportsFor(useReports(), track.id).find((r) => Date.now() - r.at < FRESH_MS);
  const ground = fresh?.ground ?? trackGround(track);
  const myRide = rides.find((r) => r.trackId === track.id);
  const inner = width - 32;

  return (
    <View style={kit.fill}>
      <Page back={false} padTop={false}>
        <Hero track={track} width={width} />

        <Rise i={2} style={styles.header}>
          <View style={styles.inline}>
            <DifficultyMark level={track.difficulty} size={12} />
            <T s={13} w="600">{d.short}</T>
            <T s={13} w="600" c={color.text2}>· {track.discipline} · {track.zone}</T>
            <View style={{ marginLeft: "auto" }}>
              <Demo />
            </View>
          </View>
          <T s={34} w="800" ls={-0.035} lh={36} accessibilityRole="header">{track.name}</T>
        </Rise>

        <Rise i={3} style={[styles.grid3, kit.pad, { marginTop: 22 }]}>
          {[[num(track.lengthKm), " km", "Distância"], [`−${track.dropM}`, " m", "Desnível"], [String(x.grade), " %", "Inclinação média"]].map(([v, u, l]) => (
            <View key={l} style={{ flex: 1, gap: 2 }}>
              <T s={26} w="800" ls={-0.03} num>
                {v}
                <T s={15} w="600" c={color.text2}>{u}</T>
              </T>
              <T s={12} c={color.text2}>{l}</T>
            </View>
          ))}
        </Rise>

        <Rise i={4} style={[kit.pad, { marginTop: 20 }]}>
          <Row h={54} icon={<Ico n="trophy" c={color.accent} />} title={<View style={styles.inline}><T s={15}>Recorde</T><T s={13} c={color.text2}>{x.recordSub}</T></View>} right={<T s={17} w="700" num>{clock(track.record!.time, true)}</T>} style={kit.lineTop} last={!x.myBest} />
          {x.myBest && (
            <Row h={54} icon={<Ico n="stopwatch" c={color.text2} />} title={<View style={styles.inline}><T s={15}>O teu melhor</T><T s={13} c={color.text2}>{x.myBest.sub}</T></View>} right={<T s={17} w="700" num>{x.myBest.time}</T>} last onPress={myRide ? () => push({ name: "ride", id: myRide.id }) : undefined} />
          )}
        </Rise>

        <View style={[kit.pad, { paddingTop: 34 }]}>
          <H2>Condições</H2>
          <View style={styles.condTop}>
            <View style={{ gap: 4 }}>
              <T s={30} w="800" ls={-0.03} lh={30} c={groundTint[ground]}>{groundFem[ground]}</T>
              <T s={14} c={color.support}>{fresh ? `O teu relato · ${agoLabel(fresh.at)}` : x.lastRain}</T>
            </View>
            <View style={{ alignItems: "flex-end", gap: 8 }}>
              <T s={12} c={color.text2}>Risco de lama</T>
              <MudBars level={fresh ? { Seco: 1, Húmido: 3, Lama: 5 }[fresh.ground] : x.mud} />
            </View>
          </View>
          <View style={{ marginTop: 18 }}>
            {x.conditions.map((c, i) => (
              <Row key={i} style={kit.lineTop} icon={<Ico n={c.icon} c={c.icon === "warn" ? color.accent : color.text2} />} title={c.title} sub={c.sub} />
            ))}
            <MyReports trackId={track.id} />
          </View>
        </View>

        <View style={[kit.pad, { paddingTop: 30 }]}>
          <H2 right={x.altitude ? <T s={13} num c={color.text2}>{x.altitude}</T> : undefined}>Perfil de altitude</H2>
          <Profile width={inner} steep={x.steep} />
        </View>

        <View style={[kit.pad, { paddingTop: 30 }]}>
          <H2>Setores</H2>
          <View style={[styles.secRow, { height: undefined, marginTop: 12, paddingBottom: 8 }]}>
            <View style={{ flex: 1 }} />
            <T s={12} c={color.text2} right style={{ width: 70 }}>Teu</T>
            <T s={12} c={color.text2} right style={{ width: 64 }}>Recorde</T>
          </View>
          {x.sectors.map((s, i) => (
            <View key={s.name} style={[styles.secRow, kit.lineTop, i === x.sectors.length - 1 && kit.lineBottom]}>
              <View style={{ flex: 1, gap: 1 }}>
                <T s={15} w="600">{s.name}</T>
                <T s={12} c={color.text2}>{s.sub}</T>
              </View>
              <T s={15} w="600" num right style={{ width: 70 }}>{s.mine}</T>
              <T s={14} num right c={color.text2} style={{ width: 64 }}>{s.best}</T>
            </View>
          ))}
        </View>

        <View style={[kit.pad, { paddingTop: 30 }]}>
          <H2>Classificação</H2>
          <Seg
            value={scope}
            onChange={setScope}
            bg={color.surface}
            style={{ marginTop: 14 }}
            options={[
              { value: "geral", label: "Geral" },
              { value: "amigos", label: "Amigos" },
              { value: "semana", label: "Esta semana" },
            ]}
          />
          <View key={scope} style={{ marginTop: 10 }}>
            {x.boards[scope].map((r, i) =>
              r === "sep" ? (
                <T key={i} s={15} c={color.muted2} ls={0.2} center lh={28} accessibilityElementsHidden>···</T>
              ) : (
                <BoardRow key={i} r={r} i={i} onPress={() => (r.me && myRide ? push({ name: "ride", id: myRide.id }) : push({ name: "rider", id: r.name }))} />
              ),
            )}
          </View>
          <Tap onPress={() => push({ name: "pro", modal: true })} scaleTo={0.98} feedback="select" style={styles.full}>
            <T s={15} w="600">Classificação completa</T>
            <View style={styles.inline}>
              <ProTag />
              <Ico n="chevron" size={14} c={color.text2} />
            </View>
          </Tap>
        </View>

        {x.access.length > 0 && (
          <View style={[kit.pad, { paddingTop: 26 }]}>
            <H2>Acesso</H2>
            <View style={{ marginTop: 10 }}>
              {x.access.map((a, i) => (
                <Row
                  key={i}
                  first={i === 0}
                  h={64}
                  icon={<Ico n={a.icon} size={20} c={color.support} sw={1.8} />}
                  title={a.title}
                  titleW="600"
                  sub={a.sub}
                  right={
                    a.directions ? (
                      <Tap onPress={() => openDirections(track.points[0][0], track.points[0][1])} scaleTo={0.94} style={styles.dirBtn}>
                        <T s={14} w="600">Direções</T>
                      </Tap>
                    ) : undefined
                  }
                />
              ))}
            </View>
          </View>
        )}
      </Page>

      {/* Botões por cima do mapa: voltar e partilhar. */}
      <View pointerEvents="box-none" style={[kit.bar, { top: top + 10 }]}>
        <BackBtn />
        <Round n="share" label="Partilhar" onPress={() => push({ name: "share", id: track.id, modal: true })} />
      </View>
    </View>
  );
}

function BackBtn() {
  const { pop } = useNav();
  return <Round n="back" label="Voltar" onPress={pop} iconSize={20} />;
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  header: { paddingHorizontal: 16, paddingTop: 20, gap: 6 },
  grid3: { flexDirection: "row", gap: 12, marginTop: 18 },
  condTop: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 16 },
  bar: { width: 18, height: 6, borderRadius: 3 },
  link: { height: 48, justifyContent: "center" },
  secRow: { flexDirection: "row", alignItems: "center", height: 54 },
  lead: { flexDirection: "row", alignItems: "center", gap: 12 },
  full: { height: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dirBtn: { height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: color.surface3, justifyContent: "center" },
  ghostBtn: { height: 56, borderRadius: 28, backgroundColor: color.surface3, alignItems: "center", justifyContent: "center" },
});
