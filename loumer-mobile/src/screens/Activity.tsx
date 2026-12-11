import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { rides, tracks } from "../data/demo";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color, difficulty, layout, type Difficulty } from "../theme/tokens";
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

type Item = { track: string; when: string; time: string; sub: string; record?: boolean; ride: string };
type Week = { title: string; summary: string; items: Item[] };

/** Lista do design (demonstração). Cada linha abre a análise de uma descida guardada. */
const weeks: Week[] = [
  {
    title: "Esta semana",
    summary: "7 descidas · 24:51",
    items: [
      { track: "linha-do-vale", when: "Sábado, 17:42", time: "3:38,5", sub: "Recorde · −2,0 s", record: true, ride: "r1" },
      { track: "linha-do-vale", when: "Sábado, 17:10", time: "3:44,1", sub: "+3,6 s", ride: "r4" },
      { track: "curvas-do-pinhal", when: "Quarta, 18:05", time: "4:12,8", sub: "+1,1 s", ride: "r5" },
    ],
  },
  {
    title: "1 – 7 dez.",
    summary: "6 descidas · 1 passeio",
    items: [
      { track: "pedra-solta", when: "Domingo, 10:20", time: "2:51,3", sub: "+0,9 s", ride: "r2" },
      { track: "raizes-do-bom-jesus", when: "Domingo, 11:02", time: "3:05,9", sub: "Recorde · −0,6 s", record: true, ride: "r6" },
      { track: "trilho-dos-moinhos", when: "Sexta, 9:15 · inclui Trilho dos Moinhos", time: "18,4 km", sub: "1:12:30", ride: "r3" },
    ],
  },
  {
    title: "24 – 30 nov.",
    summary: "5 descidas",
    items: [{ track: "linha-do-vale", when: "Sábado, 16:30", time: "3:40,5", sub: "Recorde anterior", ride: "r7" }],
  },
];
const extra = [
  ["Linha do Vale", "Sábado, 16:31", "3:47,0"],
  ["Linha do Vale", "Sábado, 15:58", "3:51,4"],
  ["Pedra Solta", "Sexta, 18:20", "2:58,7"],
  ["Pedra Solta", "Sexta, 17:52", "3:02,1"],
];
const rideList = [
  ["Volta ao Sameiro", "Domingo passado, 10:12", "18,4 km", "1:24:10", "r3"],
  ["Bom Jesus pela estrada velha", "3 dez., 09:40", "12,6 km", "58:32", "r3"],
];

/** Miniatura 64 × 64: mapa real com o traçado na cor da dificuldade. */
function Thumb({ trackId, tint }: { trackId: string; tint?: string }) {
  const t = tracks.find((x) => x.id === trackId) ?? tracks[0];
  const c = tint ?? (t.difficulty === "preta" ? color.text : undefined);
  return <TrackTile points={t.points} width={64} height={64} radius={14} pins={false} tint={c ?? diffColor(t.difficulty)} delay={300} />;
}
const diffColor = (d: Difficulty) => difficulty[d].color;

function RunRow({ item, i, first }: { item: Item; i: number; first: boolean }) {
  const { push } = useNav();
  const t = tracks.find((x) => x.id === item.track) ?? tracks[0];
  const ride = item.track === "trilho-dos-moinhos";
  return (
    <Animated.View entering={rise(i, 200)}>
      <Tap onPress={() => push({ name: "ride", id: item.ride })} scaleTo={0.98} feedback="select" style={[styles.run, !first && kit.lineTop]}>
        <Thumb trackId={item.track} tint={ride ? color.success : undefined} />
        <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
          <View style={styles.inline}>
            {ride ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color.success }} /> : <DifficultyMark level={t.difficulty} size={10} />}
            <T s={16} w="600" numberOfLines={1} style={{ flexShrink: 1 }}>{ride ? "Passeio ao Monte Frio" : t.name}</T>
          </View>
          <T s={13} c={color.text2} numberOfLines={1}>{item.when}</T>
        </View>
        <View style={{ alignItems: "flex-end", gap: 3 }}>
          <T s={20} w={item.record ? "800" : "700"} ls={-0.02} num>{item.time}</T>
          <T s={12} w={item.record ? "700" : "400"} num c={item.record ? color.accent : color.text2}>{item.sub}</T>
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
  const title = track ? `${track.name}${r.runs.length > 1 ? ` +${r.runs.length - 1}` : ""}` : r.mode === "descida" ? "Descida" : "Passeio";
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
  const [more, setMore] = useState(false);
  const turn = useSharedValue(0);
  const chev = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180 + 90}deg` }] }));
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
            <T s={28} w="800" ls={-0.03} num>19</T>
            <T s={12} c={color.text2}>Descidas em dez.</T>
          </View>
          <View style={{ gap: 2 }}>
            <T s={28} w="800" ls={-0.03} num>−4 120<T s={15} w="600" c={color.text2}> m</T></T>
            <T s={12} c={color.text2}>Desnível</T>
          </View>
          <View style={{ gap: 2 }}>
            <T s={28} w="800" ls={-0.03} num c={color.accent}>3</T>
            <T s={12} c={color.text2}>Recordes</T>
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

      {f !== "ride" && (
        <Animated.View key="runs" entering={FadeIn.duration(280)} exiting={FadeOut.duration(160)}>
          {weeks.map((w, wi) => (
            <View key={w.title} style={[kit.pad, { paddingTop: wi === 0 ? 26 : 22 }]}>
              <View style={styles.weekHead}>
                <T s={17} w="700">{w.title}</T>
                <T s={13} num c={color.text2}>{w.summary}</T>
              </View>
              {w.items.map((it, i) => (
                <RunRow key={i} item={it} i={wi * 3 + i} first={i === 0} />
              ))}
              {wi === 0 && (
                <>
                  {more &&
                    extra.map(([n, when, t], i) => (
                      <Animated.View key={i} entering={rise(i)} exiting={FadeOut.duration(150)}>
                        <Tap onPress={() => push({ name: "ride", id: "r4" })} scaleTo={0.98} feedback="select" style={[styles.extra, kit.lineTop]}>
                          <View style={{ marginHorizontal: 4 }}>
                            <DifficultyMark level={n === "Pedra Solta" ? "vermelha" : "preta"} size={10} />
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <T s={15} w="600">{n}</T>
                            <T s={13} c={color.text2}>{when}</T>
                          </View>
                          <T s={17} w="700" num>{t}</T>
                        </Tap>
                      </Animated.View>
                    ))}
                  <Tap
                    onPress={() => {
                      turn.value = withTiming(more ? 0 : 1, { duration: 300, easing: designEase });
                      setMore(!more);
                    }}
                    scaleTo={0.98}
                    feedback="select"
                    accessibilityState={{ expanded: more }}
                    style={[styles.more, kit.lineTop]}
                  >
                    <T s={14} w="600" c={color.accent}>{more ? "Mostrar menos" : "Mais 4 descidas"}</T>
                    <Animated.View style={chev}>
                      <Ico n="chevron" size={12} c={color.accent} />
                    </Animated.View>
                  </Tap>
                </>
              )}
            </View>
          ))}
        </Animated.View>
      )}

      {f !== "dh" && (
        <Animated.View key="rides" entering={FadeIn.duration(280)} exiting={FadeOut.duration(160)} style={[kit.pad, { paddingTop: 26 }]}>
          <View style={styles.weekHead}>
            <T s={17} w="700">Passeios</T>
            <T s={13} num c={color.text2}>2 este mês · 31 km</T>
          </View>
          {rideList.map(([n, when, km, time, id], i) => (
            <Animated.View key={n} entering={rise(i, 100)}>
              <Tap onPress={() => push({ name: "ride", id })} scaleTo={0.98} feedback="select" style={[styles.run, i > 0 && kit.lineTop]}>
                <Thumb trackId={i ? "raizes-do-bom-jesus" : "curvas-do-pinhal"} tint={color.success} />
                <View style={{ flex: 1, gap: 3 }}>
                  <T s={16} w="600">{n}</T>
                  <T s={13} c={color.text2}>{when}</T>
                </View>
                <View style={{ alignItems: "flex-end", gap: 3 }}>
                  <T s={18} w="700" num>{km}</T>
                  <T s={12} num c={color.text2}>{time}</T>
                </View>
              </Tap>
            </Animated.View>
          ))}
        </Animated.View>
      )}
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
