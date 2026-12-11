import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Extrapolation,
  FadeIn,
  ReduceMotion,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { clock, num, rides, today, trackById, tracks, week } from "../data/demo";
import { defaultTitle, useRideDetails } from "../state/rideDetails";
import { skyName, useForecast } from "../data/weather";
import { useMyRides } from "../state/myRides";
import { weekStart, whenLabel, type MyRide } from "../state/myRidesShared";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color, layout } from "../theme/tokens";
import { Wordmark } from "../ui/Brand";
import { ProPromo } from "../ui/ProPromo";
import { timeColor } from "../theme/sectors";
import { useCountUp } from "../ui/CountUp";
import { DifficultyMark } from "../ui/DifficultyMark";
import { Icon } from "../ui/Icon";
import { Lou } from "../ui/Lou";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { Txt } from "../ui/Txt";
import { HomeBoards, HomeFeed, HomeFriends, HomeGhost, HomeWeather } from "./HomeExtras";
import Svg, { Path } from "react-native-svg";

const HERO_H = 340;

/** 1480 → "1 480" (espaço como separador de milhares, como em Portugal). */
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** A semana a partir das tuas gravações: descidas por dia (segunda a domingo) e totais. */
function realWeek(mine: MyRide[]) {
  const start = weekStart();
  const prev = start - 7 * 86400000;
  const thisWeek = mine.filter((r) => r.started >= start && r.mode === "descida");
  const rides = [0, 0, 0, 0, 0, 0, 0];
  for (const r of thisWeek) rides[(new Date(r.started).getDay() + 6) % 7]++;
  const last = mine.filter((r) => r.started >= prev && r.started < start && r.mode === "descida").length;
  return {
    days: week.days,
    rides,
    descents: thisWeek.length,
    vsLast: thisWeek.length - last,
    km: thisWeek.reduce((a, r) => a + r.distanceM, 0) / 1000,
    dropM: Math.round(thisWeek.reduce((a, r) => a + r.dropM, 0)),
    descending: thisWeek.reduce((a, r) => a + r.seconds, 0),
  };
}

/** Cartão da tua última gravação: só o que o GPS mediu. */
function LastMine({ r }: { r: MyRide }) {
  const { push } = useNav();
  const time = useCountUp(r.seconds);
  const det = useRideDetails(r.id);
  const track = r.runs[0] ? tracks.find((t) => t.id === r.runs[0].trackId) : undefined;
  return (
    <Animated.View entering={rise(5)}>
      <Tap onPress={() => push({ name: "myRide", id: String(r.id) })} scaleTo={0.98} style={styles.last} accessibilityLabel={`Última gravação, ${clock(r.seconds)}`}>
        <View style={styles.rowBetween}>
          <Txt style={styles.label}>{r.mode === "descida" ? "Última descida" : "Último passeio"}</Txt>
          <Txt tabular style={styles.label2}>{whenLabel(r.started)}{r.demo ? " · Exemplo" : ""}</Txt>
        </View>
        <View style={styles.trackLine}>
          {track && <DifficultyMark level={track.difficulty} />}
          <Txt style={styles.trackName} numberOfLines={1}>{det.title ?? defaultTitle(r.started, r.mode, track?.name)}</Txt>
        </View>
        <View style={styles.timeRow}>
          <Txt tabular style={styles.bigTime}>{clock(time)}</Txt>
        </View>
        <View style={styles.trio}>
          {[
            [`${num(r.distanceM / 1000, 2)} km`, "Distância"],
            [`−${Math.round(r.dropM)} m`, "Desnível"],
            [`${Math.round(r.maxSpeed)} km/h`, "Máxima"],
          ].map(([v, l]) => (
            <View key={l} style={styles.trioItem}>
              <Txt tabular style={styles.trioValue}>{v}</Txt>
              <Txt style={styles.label2Small}>{l}</Txt>
            </View>
          ))}
        </View>
        <View style={styles.more}>
          <Txt style={styles.moreText}>Ver gravação</Txt>
          <Icon name="chevronRight" size={16} tint={color.text2} strokeWidth={2} />
        </View>
      </Tap>
    </Animated.View>
  );
}

/** Título do Início: o tempo de agora, simples (céu e graus). */

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function todayLabel() {
  const d = new Date();
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Barra de um dia da semana: cresce de baixo quando o ecrã abre. */
function DayBar({ value, max, active, index }: { value: number; max: number; active: boolean; index: number }) {
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.value = withDelay(500 + index * 30, withTiming(1, { duration: 700, easing: designEase, reduceMotion: ReduceMotion.System }));
  }, [grow, index]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.value }] }));
  const empty = value === 0;
  return (
    <Animated.View
      style={[
        styles.bar,
        { height: empty ? 4 : Math.max(22, (value / max) * 70), borderRadius: empty ? 2 : 4 },
        { backgroundColor: active ? color.accent : empty ? color.surface2 : "#28322B" },
        style,
      ]}
    />
  );
}

export function HomeScreen() {
  const { setTab, push } = useNav();
  const top = useTopInset();
  const forecast = useForecast();
  const ride = rides[0];
  const track = trackById(ride.trackId ?? "");
  const time = useCountUp(ride.trackTime ?? 0);
  const mine = useMyRides();
  // Com gravações tuas, a semana é a tua; sem nenhuma, fica a demonstração.
  const wk = mine.length ? realWeek(mine) : week;
  const runs = useCountUp(wk.descents);
  const maxDay = Math.max(1, ...wk.rides);
  const busiest = wk.rides.some((v) => v > 0) ? wk.rides.indexOf(Math.max(...wk.rides)) : -1;

  // A fotografia entra a assentar (escala 1,08 → 1) e acompanha o scroll mais devagar.
  const settle = useSharedValue(0);
  useEffect(() => {
    settle.value = withTiming(1, { duration: 1600, easing: designEase, reduceMotion: ReduceMotion.System });
  }, [settle]);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const photo = useAnimatedStyle(() => ({
    opacity: 0.4 + settle.value * 0.6,
    transform: [
      { translateY: interpolate(scrollY.value, [-200, 0, HERO_H], [-100, 0, HERO_H * 0.4], Extrapolation.CLAMP) },
      { scale: interpolate(scrollY.value, [-200, 0], [1.3, 1], Extrapolation.CLAMP) * (1.08 - settle.value * 0.08) },
    ],
  }));

  return (
    <View style={styles.fill}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: layout.bottomInset + 16 }}>
        {/* Abertura: serra com nevoeiro, estado dos trilhos e das três zonas. */}
        <View style={{ height: HERO_H, overflow: "hidden" }}>
          <Animated.Image
            source={require("../../assets/design/inicio-serra.jpg")}
            resizeMode="cover"
            style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }, photo]}
            accessibilityLabel="Serra coberta de pinhal com nevoeiro no vale, de manhã"
          />
          <LinearGradient
            colors={["rgba(11,15,12,0.55)", "rgba(11,15,12,0)", "rgba(11,15,12,0)", "rgba(11,15,12,0.85)", color.bg]}
            locations={[0, 0.22, 0.45, 0.82, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          <Animated.View entering={FadeIn.duration(500)} style={[styles.heroTop, { top: top + 10 }]}>
            <View style={styles.brand}>
              <Wordmark size={28} />
              <Txt style={styles.demo}>EXEMPLO</Txt>
            </View>
            <View style={styles.heroActions}>
              <Tap onPress={() => push({ name: "assistant" })} style={styles.iconHit} scaleTo={0.92} accessibilityLabel="Falar com o Lou">
                <View style={styles.louWrap}>
                  <Lou size={34} />
                </View>
              </Tap>
              <Tap onPress={() => push({ name: "notifications" })} style={styles.iconHit} scaleTo={0.92} accessibilityLabel="Notificações, 1 nova">
                <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
                  <Path d="M10 20.5a2 2 0 0 0 4 0" />
                </Svg>
                <View style={styles.unread} />
              </Tap>
            </View>
          </Animated.View>

          <View style={styles.heroBottom}>
            <Animated.View entering={rise(1)}>
              <Txt style={styles.place}>{forecast?.place ?? "Braga"} · {todayLabel()}</Txt>
            </Animated.View>
            <Animated.View entering={rise(2)}>
              <Txt style={styles.headline} accessibilityRole="header">{forecast ? `${skyName[forecast.sky]}, ${forecast.temp}°` : `Sol, ${today.tempC}°`}</Txt>
            </Animated.View>
            <Animated.View entering={rise(3)}>
              <Tap onPress={() => push({ name: "weather" })} scaleTo={0.98} hitSlop={8} accessibilityLabel="Abrir a previsão">
                <Txt tabular style={styles.weather}>
                  Vento {forecast?.windKmh ?? today.windKmh} km/h  <Txt style={[styles.weather, { color: color.accent, fontWeight: "600" }]}>Previsão ›</Txt>
                </Txt>
              </Tap>
            </Animated.View>
          </View>
        </View>

        {/* Ordem: a tua semana, o tempo, a classificação dos amigos, a comunidade e, no fim, a tua última descida. */}
        {/* A semana: número grande, barras por dia e totais numa linha. */}
        <Animated.View entering={rise(7)} style={styles.week}>
          <View style={styles.rowBetween}>
            <Txt style={styles.label}>Esta semana</Txt>
            <Tap onPress={() => setTab("activity")} hitSlop={12} scaleTo={0.94} accessibilityLabel="Ver histórico">
              <Txt style={[styles.label, { color: color.accent }]}>Histórico</Txt>
            </Tap>
          </View>
          <View style={styles.weekHead}>
            <Txt tabular style={styles.weekNum}>{Math.round(runs)}</Txt>
            <Txt style={styles.trackName}>descidas</Txt>
            <Txt tabular style={[styles.label2, { marginLeft: "auto" }]}>{wk.vsLast >= 0 ? "+" : "−"}{Math.abs(wk.vsLast)} vs. semana passada</Txt>
          </View>
          <View style={styles.bars}>
            {wk.rides.map((v, i) => (
              <View key={i} style={styles.barCol}>
                <View style={styles.barSlot}>
                  <DayBar value={v} max={maxDay} active={i === busiest} index={i} />
                </View>
                <Txt style={[styles.day, i === busiest && { color: color.text, fontWeight: "700" }]}>{wk.days[i]}</Txt>
              </View>
            ))}
          </View>
          <Txt tabular style={styles.totals}>
            <Txt tabular style={styles.totalsStrong}>{num(wk.km)}</Txt> km{"    "}
            <Txt tabular style={styles.totalsStrong}>−{thousands(wk.dropM)}</Txt> m{"    "}
            <Txt tabular style={styles.totalsStrong}>{clock(wk.descending)}</Txt> a descer
          </Txt>
        </Animated.View>
        <HomeWeather />
        <HomeBoards />
        <ProPromo />
        <HomeFriends />
        <HomeFeed />

        {/* Última descida: o tempo é o herói. Se já gravaste, é a tua; senão, a demonstração. */}
        {mine[0] ? <LastMine r={mine[0]} /> : (
        <Animated.View entering={rise(5)}>
          <Tap onPress={() => push({ name: "ride", id: ride.id })} scaleTo={0.98} style={styles.last} accessibilityLabel={`Última descida, ${track.name}, ${clock(ride.trackTime ?? 0, true)}`}>
            <View style={styles.rowBetween}>
              <Txt style={styles.label}>Última descida</Txt>
              <Txt tabular style={styles.label2}>{ride.when.replace(" · ", ", ")}</Txt>
            </View>
            <View style={styles.trackLine}>
              <DifficultyMark level={track.difficulty} />
              <Txt style={styles.trackName}>{track.name}</Txt>
              <Txt style={styles.trackMeta}>Sameiro · {track.discipline === "Downhill" ? "DH" : "Enduro"}</Txt>
            </View>
            <View style={styles.timeRow}>
              <Txt tabular style={styles.bigTime}>{clock(time, true)}</Txt>
              {ride.deltaBest !== null && (
                <View style={styles.delta}>
                  <Txt tabular style={[styles.deltaValue, { color: ride.deltaBest < 0 ? timeColor.pb : ride.deltaBest > 0 ? timeColor.slow : color.text2 }]}>
                    {ride.deltaBest <= 0 ? "−" : "+"}{num(Math.abs(ride.deltaBest))} s
                  </Txt>
                  <Txt style={styles.label2Small}>melhor pessoal</Txt>
                </View>
              )}
            </View>
            <View style={styles.trio}>
              {[
                [`${num(track.lengthKm)} km`, "Distância"],
                [`−${track.dropM} m`, "Desnível"],
                [`${Math.round(ride.maxSpeed)} km/h`, "Máxima"],
              ].map(([v, l]) => (
                <View key={l} style={styles.trioItem}>
                  <Txt tabular style={styles.trioValue}>{v}</Txt>
                  <Txt style={styles.label2Small}>{l}</Txt>
                </View>
              ))}
            </View>
            <View style={styles.more}>
              <Txt style={styles.moreText}>Ver análise e setores</Txt>
              <Icon name="chevronRight" size={16} tint={color.text2} strokeWidth={2} />
            </View>
          </Tap>
        </Animated.View>
        )}

        <HomeGhost />
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  heroTop: { position: "absolute", left: layout.gutter, right: layout.gutter - 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  demo: { fontSize: 10, lineHeight: 12, fontWeight: "600", letterSpacing: 0.6, color: "rgba(238,240,232,0.6)" },
  heroActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  iconHit: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  louWrap: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#1A211C", overflow: "hidden" },
  unread: { position: "absolute", top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: color.accent },
  heroBottom: { position: "absolute", left: layout.gutter, right: layout.gutter, bottom: 22, gap: 6 },
  place: { fontSize: 13, lineHeight: 17, fontWeight: "600", color: color.support },
  headline: { fontSize: 38, lineHeight: 39, fontWeight: "800", letterSpacing: -1.33 },
  weather: { fontSize: 15, lineHeight: 20, color: "#D9DED5" },

  last: { paddingTop: 22, paddingHorizontal: layout.gutter, borderTopWidth: 8, borderTopColor: "#101511" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  label: { fontSize: 13, lineHeight: 17, fontWeight: "600", color: color.text2 },
  label2: { fontSize: 13, lineHeight: 17, color: color.text2 },
  label2Small: { fontSize: 12, lineHeight: 15, color: color.text2 },
  trackLine: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 },
  trackName: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  trackMeta: { fontSize: 15, lineHeight: 20, color: color.text2 },
  timeRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 4 },
  bigTime: { fontSize: 80, lineHeight: 80, fontWeight: "800", letterSpacing: -4 },
  delta: { alignItems: "flex-end", gap: 2, paddingBottom: 8 },
  deltaValue: { fontSize: 22, lineHeight: 26, fontWeight: "700", letterSpacing: -0.44 },
  trio: { flexDirection: "row", gap: 12, marginTop: 18 },
  trioItem: { flex: 1, gap: 2 },
  trioValue: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  more: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 52, marginTop: 14, borderTopWidth: 1, borderTopColor: color.hairline },
  moreText: { fontSize: 15, lineHeight: 20, fontWeight: "600" },

  week: { paddingTop: 22, paddingBottom: 22, paddingHorizontal: layout.gutter, borderTopWidth: 8, borderTopColor: "#101511" },
  weekHead: { flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: 10 },
  weekNum: { fontSize: 40, lineHeight: 42, fontWeight: "800", letterSpacing: -1.6 },
  bars: { flexDirection: "row", gap: 10, height: 92, marginTop: 18, alignItems: "flex-end" },
  barCol: { flex: 1, alignItems: "center", gap: 6 },
  barSlot: { width: "100%", height: 70, justifyContent: "flex-end" },
  bar: { width: "100%", transformOrigin: "bottom" },
  day: { fontSize: 11, lineHeight: 14, color: color.text2 },
  totals: { marginTop: 16, fontSize: 15, lineHeight: 20, color: color.support },
  totalsStrong: { fontSize: 15, lineHeight: 20, fontWeight: "600", color: color.text },
});
