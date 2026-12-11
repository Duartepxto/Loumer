import { useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { clock, friendById, friendRuns, friends, num, rides, trackById, whenShort } from "../data/demo";
import { trackExtras, type Board } from "../data/design";
import { useNav } from "../nav/nav";
import { rise } from "../theme/motion";
import { color, layout } from "../theme/tokens";
import { Seg } from "../ui/Design";
import { Avatar, Ico, T } from "../ui/Kit";
import { Tap } from "../ui/Tap";
import { WeatherIcon, type Sky } from "../ui/WeatherIcon";
import { GhostChart } from "./Ride";
import { bestWindow, useForecast } from "../data/weather";
import { timeColor } from "../theme/sectors";

/** Cabeçalho de secção do Início: título à esquerda, ligação amarela à direita. */
function Head({ title, link, onPress }: { title: string; link?: string; onPress?: () => void }) {
  return (
    <View style={styles.head}>
      <T s={20} w="700" ls={-0.02}>{title}</T>
      {link && (
        <Tap onPress={onPress} hitSlop={12} scaleTo={0.94}>
          <T s={14} w="600" c={color.accent}>{link}</T>
        </Tap>
      )}
    </View>
  );
}

const hours: [string, Sky, number, number][] = [
  ["Agora", "sun", 11, 0], ["12h", "sun", 12, 0], ["13h", "sun", 13, 0], ["14h", "sun", 13, 0], ["15h", "part", 12, 5], ["16h", "part", 11, 5], ["17h", "cloud", 9, 10], ["18h", "cloud", 8, 10],
];

/** Meteorologia em pequeno: melhor janela e as próximas horas. Abre a previsão completa. */
export function HomeWeather() {
  const { push } = useNav();
  const f = useForecast();
  const win = f ? bestWindow(f.hours) : "hoje, 10h–15h";
  const rows: [string, Sky, number, number][] = f ? f.hours.slice(0, 8).map((h) => [h.label, h.sky, h.temp, h.rain]) : hours;
  const rainLine = f ? (f.nextRainDay ? `A chuva volta ${f.nextRainDay === "sábado" || f.nextRainDay === "domingo" ? "no" : "na"} ${f.nextRainDay}.` : "Sem chuva prevista nos próximos dias.") : "A chuva volta na segunda.";
  return (
    <Animated.View entering={rise(6)} style={styles.section}>
      <Head title="Meteorologia" link="Previsão" onPress={() => push({ name: "weather" })} />
      <Tap onPress={() => push({ name: "weather" })} scaleTo={0.98} style={styles.window}>
        <View style={{ width: 4, alignSelf: "stretch", borderRadius: 2, backgroundColor: color.accent }} />
        <View style={{ flex: 1, gap: 2 }}>
          <T s={15} w="700">{win ? `Melhor janela: ${win}` : f && f.hours.every((h) => h.rain < 20) ? "Sem chuva nas próximas 12 horas" : "Chuva nas próximas horas"}</T>
          <T s={13} c={color.support}>{rainLine}{f ? "" : " · Exemplo"}</T>
        </View>
        <Ico n="chevron" size={14} c={color.text2} />
      </Tap>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -layout.gutter, marginTop: 14 }} contentContainerStyle={{ paddingHorizontal: layout.gutter - 6, gap: 2 }}>
        {rows.map(([h, sky, t, rain], i) => (
          <Animated.View key={h} entering={FadeIn.delay(300 + i * 40).duration(400)} style={{ width: 48, alignItems: "center", gap: 6 }}>
            <T s={12} w={i === 0 ? "700" : "500"} c={i === 0 ? color.text : color.text2}>{h}</T>
            <WeatherIcon sky={sky} size={20} />
            <T s={15} w="700" num>{t}°</T>
            <T s={11} num c={rain ? color.gps : color.muted2}>{rain} %</T>
          </Animated.View>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

/** Os amigos (exemplo) e a última descida de cada um. */
function friendCards() {
  return friends.map((f) => {
    const last = friendRuns.filter((r) => r.who === f.id).sort((a, b) => b.started - a.started)[0];
    const t = last ? trackById(last.trackId) : null;
    return {
      id: f.id,
      ini: f.ini,
      name: f.name.split(" ")[0],
      what: last && t ? `${clock(last.time, true)} · ${t.name}` : "Sem descidas",
      when: last ? whenShort(last.started).split(" · ")[0].toLowerCase() : "",
      hot: last ? Date.now() - last.started < 2 * 86400000 : false,
    };
  });
}

/** Amigos: quem andou a rolar. Toca num para ver o perfil; "Todos" abre a lista. */
export function HomeFriends() {
  const { push } = useNav();
  return (
    <Animated.View entering={rise(8)} style={styles.section}>
      <Head title="Amigos" link="Todos" onPress={() => push({ name: "friends" })} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -layout.gutter, marginTop: 14 }} contentContainerStyle={{ paddingHorizontal: layout.gutter, gap: 10 }}>
        {friendCards().map((f, i) => (
          <Animated.View key={f.ini} entering={FadeIn.delay(200 + i * 50).duration(400)}>
            <Tap onPress={() => push({ name: "rider", id: f.id })} scaleTo={0.95} style={styles.friend}>
              <View>
                <Avatar ini={f.ini} size={48} />
                {f.hot && <View style={styles.hot} />}
              </View>
              <T s={14} w="700" style={{ marginTop: 10 }}>{f.name}</T>
              <T s={12} num c={color.support} numberOfLines={1}>{f.what}</T>
              <T s={11} c={color.text2}>{f.when}</T>
            </Tap>
          </Animated.View>
        ))}
        <Tap onPress={() => push({ name: "friends" })} scaleTo={0.95} style={[styles.friend, { alignItems: "center", justifyContent: "center", gap: 8 }]}>
          <View style={styles.plus}>
            <Ico n="plus" size={18} />
          </View>
          <T s={13} w="600" c={color.support} center>Encontrar riders</T>
        </Tap>
      </ScrollView>
    </Animated.View>
  );
}

/** Classificação de uma pista recente em cartão: Amigos ou Geral, top e a tua linha. */
function BoardCard({ trackId, when, w }: { trackId: string; when: string; w: number }) {
  const { push } = useNav();
  const track = trackById(trackId);
  const x = trackExtras(track);
  const [scope, setScope] = useState<"amigos" | "geral">("amigos");
  const rows = x.boards[scope].filter((r): r is Exclude<Board, "sep"> => r !== "sep");
  const meRow = rows.find((r) => r.me);
  const shown = [...rows.filter((r) => !r.me).slice(0, 3), ...(meRow ? [meRow] : [])].sort((a, b) => Number(a.rank) - Number(b.rank));
  return (
    <View style={[styles.board, { width: w }]}>
      <Tap onPress={() => push({ name: "track", id: track.id })} scaleTo={0.98} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ gap: 2 }}>
          <T s={17} w="700">{track.name}</T>
          <T s={12} c={color.text2}>Andaste {when}</T>
        </View>
        <Ico n="chevron" size={14} c={color.text2} />
      </Tap>
      <Seg value={scope} onChange={setScope} style={{ marginTop: 12 }} options={[{ value: "amigos", label: "Amigos" }, { value: "geral", label: "Geral" }]} />
      <Animated.View key={scope} entering={FadeIn.duration(300)} style={{ marginTop: 6 }}>
        {shown.map((r, i) => (
          <View key={r.ini + r.rank} style={[styles.boardRow, i > 0 && { borderTopWidth: 1, borderTopColor: color.hairline }, r.me && styles.meRow]}>
            <T s={14} w="700" num c={r.rank === "1" ? color.accent : r.me ? color.text : color.text2} style={{ width: 26 }}>{r.rank}</T>
            <Avatar ini={r.ini} size={28} me={r.me} />
            <T s={14} w="600" style={{ flex: 1 }} numberOfLines={1}>{r.name}</T>
            <T s={14} w="700" num>{r.time}</T>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

/** Classificações das pistas onde andaste há pouco, a deslizar para o lado. */
export function HomeBoards() {
  const { width } = useWindowDimensions();
  const w = width - layout.gutter * 2 - 24;
  return (
    <Animated.View entering={rise(9)} style={styles.section}>
      <Head title="Classificações recentes" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={w + 10} decelerationRate="fast" style={{ marginHorizontal: -layout.gutter, marginTop: 14 }} contentContainerStyle={{ paddingHorizontal: layout.gutter, gap: 10 }}>
        {[...new Set(rides.map((r) => r.trackId as string))].map((id) => (
          <BoardCard key={id} trackId={id} when={(rides.find((r) => r.trackId === id)?.when.split(" · ")[0] ?? "").toLowerCase()} w={w} />
        ))}
      </ScrollView>
    </Animated.View>
  );
}

/** O fantasma da tua última descida: contra o teu melhor ou contra o amigo mais rápido nessa pista. */
export function HomeGhost() {
  const { push } = useNav();
  const { width } = useWindowDimensions();
  const ride = rides[0];
  const rival = friendRuns.filter((r) => r.trackId === ride.trackId).sort((a, b) => a.time - b.time)[0];
  const rivalName = rival ? (friendById(rival.who)?.short ?? "") : "";
  const [who, setWho] = useState<"best" | "rival">(rival ? "rival" : "best");
  const mine = who === "best" || !rival;
  const other = mine ? ride.sectorBest : rival.sectors;
  const gap = Math.round((ride.sectorTimes.reduce((a, b) => a + b, 0) - other.reduce((a, b) => a + b, 0)) * 10) / 10;
  const vs = mine ? "do teu melhor" : `de ${rivalName}`;
  return (
    <Animated.View entering={rise(7)} style={styles.section}>
      <Head title="Fantasma" link="Análise" onPress={() => push({ name: "ride", id: ride.id })} />
      <T s={14} c={color.support} style={{ marginTop: 4 }}>
        {ride.title}, {ride.when.split(" · ")[0].toLowerCase()} · {gap <= 0 ? <T s={14} w="700" num c={timeColor.pb}>{gap === 0 ? "igual ao teu melhor" : `${num(-gap)} s à frente ${vs}`}</T> : <T s={14} w="700" num>{num(gap)} s atrás {vs}</T>}
      </T>
      {rival && (
        <Seg
          value={who}
          onChange={setWho}
          bg={color.surface}
          style={{ marginTop: 12 }}
          options={[
            { value: "rival", label: `${rivalName} · ${clock(rival.time, true)}` },
            { value: "best", label: "O teu melhor" },
          ]}
        />
      )}
      <Tap onPress={() => push({ name: "ride", id: ride.id })} scaleTo={0.99}>
        <GhostChart key={who} width={width - layout.gutter * 2} me={ride.sectorTimes} other={other} top={10} />
      </Tap>
    </Animated.View>
  );
}

type Post = {
  id: string;
  who: string;
  ini: string;
  name: string;
  when: string;
  text: string;
  track?: string;
  time?: string;
  badge?: { label: string; tint: string };
};

/** O que os amigos desceram (exemplo): a descida mais recente primeiro. */
function feedPosts(): Post[] {
  return [...friendRuns]
    .sort((a, b) => b.started - a.started)
    .slice(0, 3)
    .map((r) => {
      const f = friendById(r.who);
      const t = trackById(r.trackId);
      const isRecord = t.record?.time === r.time;
      return {
        id: `${r.who}-${r.started}`,
        who: r.who,
        ini: f?.ini ?? "",
        name: f?.short ?? "",
        when: whenShort(r.started).split(" · ")[0],
        text: "",
        track: t.name,
        time: clock(r.time, true),
        badge: isRecord ? { label: "Recorde da pista", tint: timeColor.best } : undefined,
      };
    });
}

/** Uma publicação de outro rider: texto, e um tempo ou uma foto quando há. */
function FeedPost({ p, i }: { p: Post; i: number }) {
  const { push } = useNav();
  const [liked, setLiked] = useState(false);
  return (
    <Animated.View entering={FadeIn.delay(200 + i * 60).duration(400)} style={[styles.post, i > 0 && { borderTopWidth: 1, borderTopColor: color.hairline }]}>
      <Tap onPress={() => push({ name: "rider", id: p.who })} scaleTo={0.98} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Avatar ini={p.ini} size={36} />
        <View style={{ flex: 1 }}>
          <T s={15} w="700">{p.name}</T>
          <T s={12} c={color.text2}>{p.when}{p.track ? ` · ${p.track}` : ""}</T>
        </View>
      </Tap>
      {p.text ? <T s={15} style={{ marginTop: 10, lineHeight: 21 }}>{p.text}</T> : null}
      {p.time && (
        <View style={styles.postTime}>
          <T s={30} w="800" num ls={-0.04}>{p.time}</T>
          {p.badge && <T s={13} w="700" num c={p.badge.tint}>{p.badge.label}</T>}
        </View>
      )}
      <View style={styles.postFoot}>
        <Tap onPress={() => setLiked((v) => !v)} hitSlop={10} scaleTo={0.9} style={{ flexDirection: "row", alignItems: "center", gap: 6 }} accessibilityLabel="Dar parabéns">
          <Ico n="bolt" size={16} c={liked ? color.accent : color.text2} />
          <T s={13} w="600" c={liked ? color.accent : color.text2}>{liked ? "Deste parabéns" : "Dar parabéns"}</T>
        </Tap>
      </View>
    </Animated.View>
  );
}

/** O que a comunidade anda a fazer: tempos, avisos de trilho e fotos. */
export function HomeFeed() {
  return (
    <Animated.View entering={rise(6)} style={styles.section}>
      <Head title="Os teus amigos desceram" />
      {feedPosts().map((p, i) => (
        <FeedPost key={p.id} p={p} i={i} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  post: { paddingVertical: 16 },
  postTime: { flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: 10 },
  postFoot: { flexDirection: "row", gap: 18, marginTop: 12 },
  section: { paddingTop: 22, paddingBottom: 22, paddingHorizontal: layout.gutter, borderTopWidth: 8, borderTopColor: "#101511" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  window: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: color.surface },
  friend: { width: 112, height: 150, padding: 12, borderRadius: 18, backgroundColor: color.surface },
  hot: { position: "absolute", right: 0, top: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: color.accent, borderWidth: 2, borderColor: color.surface },
  plus: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.surface3, alignItems: "center", justifyContent: "center" },
  board: { padding: 14, borderRadius: 20, backgroundColor: color.surface },
  boardRow: { flexDirection: "row", alignItems: "center", gap: 10, height: 46 },
  meRow: { backgroundColor: color.hairline, marginHorizontal: -14, paddingHorizontal: 14 },
});
