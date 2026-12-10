import { useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { trackById } from "../data/demo";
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
import { Image } from "react-native";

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
          <T s={13} c={color.support}>{rainLine}{f ? "" : " · Demo"}</T>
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

const friends = [
  { ini: "IC", name: "Inês", what: "3:27,0 no Vale", when: "ontem", hot: true },
  { ini: "TF", name: "Tiago", what: "2.º no Vale", when: "sábado" },
  { ini: "MS", name: "Marco", what: "lama no S2", when: "quarta" },
  { ini: "JR", name: "Joana", what: "série de 21 dias", when: "hoje" },
  { ini: "AL", name: "André", what: "3 descidas", when: "ontem" },
];

/** Amigos: quem andou a rolar. Toca num para ver o perfil; "Todos" abre a lista. */
export function HomeFriends() {
  const { push } = useNav();
  return (
    <Animated.View entering={rise(8)} style={styles.section}>
      <Head title="Amigos" link="Todos" onPress={() => push({ name: "friends" })} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -layout.gutter, marginTop: 14 }} contentContainerStyle={{ paddingHorizontal: layout.gutter, gap: 10 }}>
        {friends.map((f, i) => (
          <Animated.View key={f.ini} entering={FadeIn.delay(200 + i * 50).duration(400)}>
            <Tap onPress={() => push({ name: "rider", id: f.ini })} scaleTo={0.95} style={styles.friend}>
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
        <BoardCard trackId="linha-do-vale" when="ontem" w={w} />
        <BoardCard trackId="pedra-solta" when="ontem" w={w} />
        <BoardCard trackId="curvas-do-pinhal" when="há 2 semanas" w={w} />
      </ScrollView>
    </Animated.View>
  );
}

/** O fantasma: onde ganhas e perdes tempo contra o teu melhor ou contra um amigo. */
export function HomeGhost() {
  const { push } = useNav();
  const { width } = useWindowDimensions();
  const [who, setWho] = useState<"best" | "tiago">("tiago");
  const mine = who === "best";
  return (
    <Animated.View entering={rise(7)} style={styles.section}>
      <Head title="Fantasma" link="Análise" onPress={() => push({ name: "ride", id: "r1" })} />
      <T s={14} c={color.support} style={{ marginTop: 4 }}>
        Linha do Vale, ontem · {mine ? <T s={14} w="700" num c={timeColor.pb}>2,0 s à frente</T> : <T s={14} w="700" num>13,6 s atrás do Tiago</T>}
      </T>
      <Seg value={who} onChange={setWho} bg={color.surface} style={{ marginTop: 12 }} options={[{ value: "tiago", label: "Tiago F. · 3:24,9" }, { value: "best", label: "O teu melhor · 3:40,5" }]} />
      <Tap onPress={() => push({ name: "ride", id: "r1" })} scaleTo={0.99}>
        <GhostChart key={who} width={width - layout.gutter * 2} mine={mine} top={10} />
      </Tap>
      <T s={13} c={color.text2} style={{ marginTop: 6 }}>{mine ? "Perdes um pouco no S2 e ganhas tudo no S3." : "É no S2 e no S3 que o Tiago te foge."}</T>
    </Animated.View>
  );
}

type Post = {
  ini: string;
  name: string;
  when: string;
  text: string;
  track?: string;
  time?: string;
  badge?: { label: string; tint: string };
  photo?: number;
  warn?: boolean;
  likes: number;
  comments: number;
};

const posts: Post[] = [
  { ini: "IC", name: "Inês C.", when: "há 2 h", text: "Finalmente abaixo dos 3:30 no Vale. O S3 seco faz toda a diferença.", track: "Linha do Vale", time: "3:27,0", badge: { label: "−1,8 s · melhor pessoal", tint: timeColor.pb }, likes: 14, comments: 3 },
  { ini: "MS", name: "Marco S.", when: "há 5 h", text: "Lama no S2 das Curvas do Pinhal, logo a seguir à raiz grande. Vão com calma.", warn: true, likes: 9, comments: 5 },
  { ini: "JR", name: "Joana R.", when: "ontem", text: "Fim de tarde no Sameiro. Três descidas e a luz a acabar.", photo: require("../../assets/design/serra-laranja.jpg"), likes: 31, comments: 4 },
  { ini: "TF", name: "Tiago F.", when: "sábado", text: "Novo recorde na Pedra Solta. Linha por dentro na curva 4.", track: "Pedra Solta", time: "2:41,3", badge: { label: "Recorde da pista", tint: timeColor.best }, likes: 52, comments: 11 },
];

/** Uma publicação de outro rider: texto, e um tempo ou uma foto quando há. */
function FeedPost({ p, i }: { p: Post; i: number }) {
  const { push } = useNav();
  const { width } = useWindowDimensions();
  const [liked, setLiked] = useState(false);
  return (
    <Animated.View entering={FadeIn.delay(200 + i * 60).duration(400)} style={[styles.post, i > 0 && { borderTopWidth: 1, borderTopColor: color.hairline }]}>
      <Tap onPress={() => push({ name: "rider", id: p.ini })} scaleTo={0.98} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Avatar ini={p.ini} size={36} />
        <View style={{ flex: 1 }}>
          <T s={15} w="700">{p.name}</T>
          <T s={12} c={color.text2}>{p.when}{p.track ? ` · ${p.track}` : ""}</T>
        </View>
        {p.warn && (
          <View style={styles.warn}>
            <Ico n="warn" size={13} c={color.accent} />
            <T s={12} w="700" c={color.accent}>Aviso de trilho</T>
          </View>
        )}
      </Tap>
      <T s={15} style={{ marginTop: 10, lineHeight: 21 }}>{p.text}</T>
      {p.time && p.badge && (
        <View style={styles.postTime}>
          <T s={30} w="800" num ls={-0.04}>{p.time}</T>
          <T s={13} w="700" num c={p.badge.tint}>{p.badge.label}</T>
        </View>
      )}
      {p.photo && <Image source={p.photo} style={{ width: width - layout.gutter * 2, height: 190, borderRadius: 16, marginTop: 12 }} resizeMode="cover" />}
      <View style={styles.postFoot}>
        <Tap onPress={() => setLiked((v) => !v)} hitSlop={10} scaleTo={0.9} style={{ flexDirection: "row", alignItems: "center", gap: 6 }} accessibilityLabel="Dar parabéns">
          <Ico n="bolt" size={16} c={liked ? color.accent : color.text2} />
          <T s={13} w="600" num c={liked ? color.accent : color.text2}>{p.likes + (liked ? 1 : 0)} parabéns</T>
        </Tap>
        <T s={13} w="600" num c={color.text2}>{p.comments} comentários</T>
      </View>
    </Animated.View>
  );
}

/** O que a comunidade anda a fazer: tempos, avisos de trilho e fotos. */
export function HomeFeed() {
  return (
    <Animated.View entering={rise(6)} style={styles.section}>
      <Head title="Na comunidade" />
      {posts.map((p, i) => (
        <FeedPost key={p.ini} p={p} i={i} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  post: { paddingVertical: 16 },
  postTime: { flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: 10 },
  postFoot: { flexDirection: "row", gap: 18, marginTop: 12 },
  warn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13, backgroundColor: "rgba(242,209,58,0.12)" },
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
