import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { rides, tracks, type Ride } from "../data/demo";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color, difficulty, layout, type Difficulty } from "../theme/tokens";
import { timeColor } from "../theme/sectors";
import { Pill } from "../ui/Design";
import { DifficultyMark } from "../ui/DifficultyMark";
import { Back, Demo, Ico, T, styles as kit } from "../ui/Kit";
import { Lou } from "../ui/Lou";
import { useTopInset } from "../ui/Screen";
import { Spinner } from "../ui/Controls";
import { Tap } from "../ui/Tap";
import { TrackTile } from "../ui/Trace";
import { clock, num } from "../data/demo";
import { rideTrail, useMyRides } from "../state/myRides";
import { whenLabel, type MyRide } from "../state/myRidesShared";
import { defaultTitle, useRideDetails } from "../state/rideDetails";

/** Miniatura 64 × 64: mapa real com o traçado na cor da dificuldade. */
function Thumb({ trackId, tint }: { trackId: string; tint?: string }) {
  const t = tracks.find((x) => x.id === trackId) ?? tracks[0];
  const c = tint ?? (t.difficulty === "preta" ? color.text : undefined);
  return <TrackTile points={t.points} width={64} height={64} radius={14} pins={false} tint={c ?? diffColor(t.difficulty)} delay={300} />;
}
const diffColor = (d: Difficulty) => difficulty[d].color;

/** Uma das descidas de exemplo: abre a análise completa. */
function RunRow({ ride, i, first }: { ride: Ride; i: number; first: boolean }) {
  const { push } = useNav();
  const t = tracks.find((x) => x.id === ride.trackId) ?? tracks[0];
  const pb = ride.pr && ride.deltaBest !== null;
  const sub = ride.deltaBest === null ? "Primeira vez" : pb ? `Melhor pessoal · −${num(Math.abs(ride.deltaBest))} s` : `+${num(ride.deltaBest)} s`;
  return (
    <Animated.View entering={rise(i, 200)}>
      <Tap onPress={() => push({ name: "ride", id: ride.id })} scaleTo={0.98} feedback="select" style={[styles.run, !first && kit.lineTop]}>
        <Thumb trackId={t.id} />
        <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
          <View style={styles.inline}>
            <DifficultyMark level={t.difficulty} size={10} />
            <T s={16} w="600" numberOfLines={1} style={{ flexShrink: 1 }}>{t.name}</T>
          </View>
          <T s={13} c={color.text2} numberOfLines={1}>{ride.when}</T>
        </View>
        <View style={{ alignItems: "flex-end", gap: 3 }}>
          <T s={20} w={pb ? "800" : "700"} ls={-0.02} num>{clock(ride.trackTime ?? ride.totalTime, true)}</T>
          <T s={12} w={pb ? "700" : "400"} num c={pb ? timeColor.pb : color.text2}>{sub}</T>
        </View>
      </Tap>
    </Animated.View>
  );
}

/** Estado vazio: linhas tracejadas a sugerir o que aí vem, o Lou e importar GPX. */
export function ActivityEmpty() {
  const top = useTopInset();
  const [st, setSt] = useState<"idle" | "busy" | "none">("idle");
  const imp = () => {
    if (st !== "idle") return;
    setSt("busy");
    setTimeout(() => {
      setSt("none");
      setTimeout(() => setSt("idle"), 2600);
    }, 1500);
  };
  return (
    <View style={[kit.fill, { paddingTop: top + 14, paddingHorizontal: 16 }]}>
      <View style={[styles.inline, { justifyContent: "space-between" }]}>
        <T s={34} w="800" ls={-0.035}>Atividade</T>
        <Demo />
      </View>
      <View style={{ marginTop: 22 }}>
        {[60, 50, 40].map((w, i) => (
          <View key={w} style={[styles.ghost, { opacity: [0.7, 0.5, 0.3][i] }, i > 0 && { borderTopWidth: 1, borderTopColor: color.surface }]}>
            <View style={styles.ghostThumb} />
            <View style={{ flex: 1, gap: 8 }}>
              <View style={{ width: `${w}%`, height: 10, borderRadius: 5, backgroundColor: color.surface }} />
              <View style={{ width: "34%", height: 8, borderRadius: 4, backgroundColor: color.surface }} />
            </View>
          </View>
        ))}
      </View>
      <View style={{ alignItems: "center", marginTop: 26 }}>
        <Animated.View entering={rise(0, 150)} style={styles.louBig}>
          <Lou size={80} />
        </Animated.View>
        <Animated.View entering={rise(0, 220)}>
          <T s={24} w="800" ls={-0.03} center style={{ marginTop: 18 }}>Ainda sem descidas</T>
        </Animated.View>
        <Animated.View entering={rise(0, 280)} style={{ maxWidth: 300 }}>
          <T s={15} lh={22} c={color.support} center style={{ marginTop: 8 }}>A primeira que gravares aparece aqui com mapa, tempo e setores.</T>
        </Animated.View>
        <Animated.View entering={rise(0, 340)} layout={LinearTransition.duration(280)}>
          <Tap onPress={imp} scaleTo={0.96} style={styles.import}>
            {st === "busy" && <Spinner size={16} />}
            <Animated.View key={st} entering={FadeIn.duration(200)}>
              <T s={15} w="600">{st === "idle" ? "Importar ficheiros GPX" : st === "busy" ? "A ler 3 ficheiros…" : "Nenhuma pista reconhecida nos ficheiros"}</T>
            </Animated.View>
          </Tap>
        </Animated.View>
      </View>
    </View>
  );
}

/** Linha de uma gravação tua: percurso, quando, tempo e distância. */
function MyRow({ r, i, first }: { r: MyRide; i: number; first: boolean }) {
  const { push } = useNav();
  const trail = useMemo(() => rideTrail(r.id), [r.id]);
  const tint = r.mode === "descida" ? color.accent : color.success;
  // Se a gravação passou por pistas conhecidas, o título é a pista (e quantas mais houver).
  const track = r.runs.length ? tracks.find((t) => t.id === r.runs[0].trackId) : undefined;
  const det = useRideDetails(r.id);
  const title = det.title ?? (track ? `${track.name}${r.runs.length > 1 ? ` +${r.runs.length - 1}` : ""}` : defaultTitle(r.started, r.mode));
  return (
    <Animated.View entering={rise(i, 150)}>
      <Tap onPress={() => push({ name: "myRide", id: String(r.id) })} scaleTo={0.98} feedback="select" style={[styles.run, !first && kit.lineTop]}>
        {trail.length > 1 ? (
          <TrackTile points={trail} width={64} height={64} radius={14} pins={false} tint={tint} delay={300} />
        ) : (
          <View style={{ width: 64, height: 64, borderRadius: 14, backgroundColor: color.surface }} />
        )}
        <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
          <View style={styles.inline}>
            {track ? <DifficultyMark level={track.difficulty} size={10} /> : <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: tint }} />}
            <T s={16} w="600" numberOfLines={1} style={{ flexShrink: 1 }}>{title}</T>
          </View>
          <T s={13} c={color.text2} numberOfLines={1}>{whenLabel(r.started)}</T>
        </View>
        <View style={{ alignItems: "flex-end", gap: 3 }}>
          <T s={20} w="700" ls={-0.02} num>{r.runs.length ? clock(Math.min(...r.runs.map((x) => x.time)), true) : clock(r.seconds)}</T>
          <T s={12} num c={color.text2}>{num(r.distanceM / 1000, 2)} km · −{Math.round(r.dropM)} m</T>
        </View>
      </Tap>
    </Animated.View>
  );
}

export function ActivityScreen() {
  const top = useTopInset();
  const { push } = useNav();
  const [f, setF] = useState<"all" | "dh" | "ride">("all");
  const mine = useMyRides();
  const hasMine = mine.length > 0;
  const now = new Date();
  const month = mine.filter((r) => {
    const d = new Date(r.started);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const MONTHS = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
  const shown = mine.filter((r) => f === "all" || (f === "dh" ? r.mode === "descida" : r.mode === "passeio"));
  const allDemo = mine.every((r) => r.demo);
  const groups = (["Esta semana", "Semana passada", "Mais antigas"] as const).filter((g) => rides.some((r) => r.group === g));
  if (rides.length === 0) return <ActivityEmpty />;
  return (
    <ScrollView style={kit.fill} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 14, paddingBottom: layout.bottomInset + 20 }}>
      <Animated.View entering={rise(0)} style={kit.pad}>
        <View style={[styles.inline, { justifyContent: "space-between" }]}>
          <T s={34} w="800" ls={-0.035} accessibilityRole="header">Atividade</T>
          {(!hasMine || allDemo) && <Demo />}
        </View>
        {hasMine ? (
          <View style={[styles.inline, { gap: 22, marginTop: 18 }]}>
            <View style={{ gap: 2 }}>
              <T s={28} w="800" ls={-0.03} num>{month.filter((r) => r.mode === "descida").length}</T>
              <T s={12} c={color.text2}>Descidas em {MONTHS[now.getMonth()]}</T>
            </View>
            <View style={{ gap: 2 }}>
              <T s={28} w="800" ls={-0.03} num>−{Math.round(month.reduce((a, r) => a + r.dropM, 0))}<T s={15} w="600" c={color.text2}> m</T></T>
              <T s={12} c={color.text2}>Desnível</T>
            </View>
            <View style={{ gap: 2 }}>
              <T s={28} w="800" ls={-0.03} num>{num(month.reduce((a, r) => a + r.distanceM, 0) / 1000)}<T s={15} w="600" c={color.text2}> km</T></T>
              <T s={12} c={color.text2}>Distância</T>
            </View>
          </View>
        ) : (
        <View style={[styles.inline, { gap: 22, marginTop: 18 }]}>
          <View style={{ gap: 2 }}>
            <T s={28} w="800" ls={-0.03} num>{rides.length}</T>
            <T s={12} c={color.text2}>Descidas</T>
          </View>
          <View style={{ gap: 2 }}>
            <T s={28} w="800" ls={-0.03} num>−{rides.reduce((a, r) => a + r.dropM, 0)}<T s={15} w="600" c={color.text2}> m</T></T>
            <T s={12} c={color.text2}>Desnível</T>
          </View>
          <View style={{ gap: 2 }}>
            <T s={28} w="800" ls={-0.03} num c={timeColor.pb}>{rides.filter((r) => r.pr && r.deltaBest !== null).length}</T>
            <T s={12} c={color.text2}>Melhores pessoais</T>
          </View>
        </View>
        )}
        <View style={[styles.inline, { marginTop: 22 }]}>
          <Pill label="Tudo" on={f === "all"} onPress={() => setF("all")} />
          <Pill label="Descidas" on={f === "dh"} onPress={() => setF("dh")} />
          <Pill label="Passeios" on={f === "ride"} onPress={() => setF("ride")} />
        </View>
      </Animated.View>

      {hasMine && (
        <View style={[kit.pad, { paddingTop: 26 }]}>
          <View style={styles.weekHead}>
            <T s={17} w="700">As tuas gravações</T>
            <T s={13} num c={color.text2}>{shown.length}</T>
          </View>
          {shown.length === 0 ? (
            <T s={14} c={color.text2} style={{ paddingVertical: 14 }}>Nada gravado neste filtro.</T>
          ) : (
            shown.map((r, i) => <MyRow key={r.id} r={r} i={i} first={i === 0} />)
          )}
        </View>
      )}
      {hasMine && (
        <View style={[kit.pad, styles.inline, { paddingTop: 34, justifyContent: "space-between" }]}>
          <T s={13} w="700" c={color.text2} ls={0.04}>EXEMPLOS DA APP</T>
          <Demo />
        </View>
      )}

      {f !== "ride" &&
        groups.map((g, gi) => (
          <Animated.View key={g} entering={FadeIn.duration(280)} exiting={FadeOut.duration(160)} style={[kit.pad, { paddingTop: gi === 0 ? 26 : 22 }]}>
            <View style={styles.weekHead}>
              <T s={17} w="700">{g}</T>
              <T s={13} num c={color.text2}>{rides.filter((r) => r.group === g).length} {rides.filter((r) => r.group === g).length === 1 ? "descida" : "descidas"}</T>
            </View>
            {rides
              .filter((r) => r.group === g)
              .map((r, i) => (
                <RunRow key={r.id} ride={r} i={gi * 3 + i} first={i === 0} />
              ))}
          </Animated.View>
        ))}
      {f === "ride" && !hasMine && <T s={14} c={color.text2} style={[kit.pad, { paddingTop: 26 }]}>Ainda sem passeios. Escolhe Passeio no ecrã Gravar.</T>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", alignItems: "center", gap: 7 },
  weekHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", height: 36 },
  run: { flexDirection: "row", alignItems: "center", gap: 14, height: 84 },
  extra: { flexDirection: "row", alignItems: "center", gap: 14, height: 64 },
  more: { height: 44, flexDirection: "row", alignItems: "center", gap: 6 },
  ghost: { flexDirection: "row", alignItems: "center", gap: 14, height: 76 },
  ghostThumb: { width: 56, height: 56, borderRadius: 12, borderWidth: 1.5, borderStyle: "dashed", borderColor: "#2B352E" },
  louBig: { width: 96, height: 96, borderRadius: 48, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
  import: { marginTop: 22, height: 48, paddingHorizontal: 20, borderRadius: 24, backgroundColor: color.surface3, flexDirection: "row", alignItems: "center", gap: 10 },
});

/** O estado vazio aberto como ecrã (a partir das Definições, na demo), com voltar. */
export function ActivityEmptyScreen() {
  const top = useTopInset();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ActivityEmpty />
      <View style={{ position: "absolute", left: 8, top: top + 10 }}>
        <Back bg="transparent" />
      </View>
    </View>
  );
}
