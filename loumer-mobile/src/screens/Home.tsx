import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { num, rides, tracks, user, week } from "../data/demo";
import { useNav } from "../nav/nav";
import { stagger } from "../theme/motion";
import { color, layout, radius, space } from "../theme/tokens";
import { Button } from "../ui/Button";
import { Wordmark, RideCard, Stat, TrackCard, cardStyle } from "../ui/Cards";
import { Bars } from "../ui/Chart";
import { DemoTag, SectionHeader } from "../ui/Controls";
import { Glass } from "../ui/Glass";
import { Icon } from "../ui/Icon";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { Txt } from "../ui/Txt";

function greeting() {
  const h = new Date().getHours();
  return h < 6 ? "Boa noite" : h < 13 ? "Bom dia" : h < 20 ? "Boa tarde" : "Boa noite";
}

const enter = (i: number) => FadeInDown.delay(180 + i * stagger * 2).duration(420);

export function HomeScreen() {
  const { setTab, push, setFocusTrack } = useNav();
  const { height, width } = useWindowDimensions();
  const top = useTopInset();
  const heroH = Math.min(600, Math.max(480, height * 0.68));
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const photo = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [-200, 0, heroH], [-100, 0, heroH * 0.45], Extrapolation.CLAMP) },
      { scale: interpolate(scrollY.value, [-200, 0], [1.4, 1.04], Extrapolation.CLAMP) },
    ],
  }));
  const heroContent = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, heroH * 0.45], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrollY.value, [0, heroH], [0, -40], Extrapolation.CLAMP) }],
  }));
  const compact = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [heroH - 160, heroH - 100], [0, 1], Extrapolation.CLAMP),
  }));

  const last = rides[0];
  const cardW = Math.min(250, width * 0.64);

  return (
    <View style={styles.fill}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: layout.bottomInset + 16 }}
      >
        {/* Abertura: fotografia a toda a largura, ações por cima. */}
        <View style={{ height: heroH, overflow: "hidden" }}>
          <Animated.Image
            source={require("../../assets/home-hero.jpg")}
            resizeMode="cover"
            style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }, photo]}
            accessibilityLabel="Rider a descer um trilho de terra na floresta"
          />
          <LinearGradient
            colors={["rgba(10,13,15,0.75)", "rgba(10,13,15,0)"]}
            style={[StyleSheet.absoluteFill, { height: 180 }]}
            pointerEvents="none"
          />
          <LinearGradient
            colors={["rgba(10,13,15,0)", "rgba(10,13,15,0.55)", color.bg]}
            locations={[0.3, 0.68, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View style={[styles.heroTop, { paddingTop: top + 6 }]}>
            <Wordmark />
            <Tap onPress={() => setTab("profile")} scaleTo={0.9} accessibilityLabel="Abrir perfil">
              <Glass style={styles.avatar}>
                <Txt variant="headline">{user.initials}</Txt>
              </Glass>
            </Tap>
          </View>
          <Animated.View style={[styles.heroBottom, heroContent]}>
            <Animated.View entering={FadeInDown.delay(60).duration(500)}>
              <Txt variant="callout" tone="text2">
                {greeting()}, {user.name}
              </Txt>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(120).duration(500)}>
              <Txt variant="largeTitle" style={styles.headline} accessibilityRole="header">
                Pronto para a próxima descida?
              </Txt>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.actions}>
              <Button label="Gravar descida" icon="record" size="lg" onPress={() => setTab("record")} style={{ flex: 1.25 }} />
              <Button label="Explorar" icon="explore" size="lg" variant="glass" onPress={() => setTab("explore")} style={{ flex: 1 }} />
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(280).duration(500)}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.conditions}>
                <Glass style={styles.condition}>
                  <Icon name="mountain" size={14} tint={color.text2} strokeWidth={2} />
                  <Txt variant="footnote">Lousã · 11°</Txt>
                </Glass>
                <Glass style={styles.condition}>
                  <View style={[styles.dot, { backgroundColor: color.success }]} />
                  <Txt variant="footnote">Piso seco</Txt>
                </Glass>
                <Tap onPress={() => { setFocusTrack(tracks[0].id); setTab("explore"); }} scaleTo={0.95}>
                  <Glass style={styles.condition}>
                    <View style={[styles.dot, { backgroundColor: color.warning }]} />
                    <Txt variant="footnote">2 relatos recentes</Txt>
                  </Glass>
                </Tap>
              </ScrollView>
            </Animated.View>
          </Animated.View>
        </View>

        <View style={styles.body}>
          <Animated.View entering={enter(0)} style={styles.block}>
            <SectionHeader title="Última descida" action="Atividade" onAction={() => setTab("activity")} />
            <RideCard ride={last} wide onPress={() => push({ name: "ride", id: last.id })} />
          </Animated.View>

          <Animated.View entering={enter(1)} style={styles.block}>
            <SectionHeader title="Esta semana" />
            <View style={[cardStyle.card, styles.week]}>
              <View style={styles.weekStats}>
                <Stat label="Descidas" value={`${week.descents}`} />
                <Stat label="Desnível" value={num(week.dropM / 1000)} unit="km" />
                <Stat label="Na pista" value={`${week.minutes}`} unit="min" />
              </View>
              <Bars values={week.rides} labels={week.days} highlight={5} height={56} />
            </View>
          </Animated.View>

          <Animated.View entering={enter(2)} style={styles.block}>
            <SectionHeader title="Pistas para descobrir" action="Mapa" onAction={() => setTab("explore")} />
          </Animated.View>
        </View>
        <Animated.View entering={enter(3)}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardW + 12}
            decelerationRate="fast"
            contentContainerStyle={styles.carousel}
          >
            {tracks.slice(1).map((t) => (
              <TrackCard key={t.id} track={t} width={cardW} onPress={() => push({ name: "track", id: t.id })} />
            ))}
          </ScrollView>
        </Animated.View>
        <View style={{ paddingHorizontal: layout.gutter, marginTop: space.xl }}>
          <DemoTag label="Dados de demonstração" />
        </View>
      </Animated.ScrollView>

      <Animated.View pointerEvents="none" style={[styles.compact, { height: top + 52 }, compact]}>
        <Glass style={[StyleSheet.absoluteFill, { borderWidth: 0, borderBottomWidth: StyleSheet.hairlineWidth }]} intensity={50} />
        <View style={[styles.compactRow, { paddingTop: top }]}>
          <Wordmark />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  heroTop: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: layout.gutter,
  },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  heroBottom: { position: "absolute", left: 0, right: 0, bottom: space.lg, paddingHorizontal: layout.gutter, gap: 10 },
  headline: { fontSize: 38, lineHeight: 42, letterSpacing: -1.2, maxWidth: 340 },
  actions: { flexDirection: "row", gap: 10, marginTop: 8 },
  conditions: { gap: 8, paddingTop: 6 },
  condition: { flexDirection: "row", alignItems: "center", gap: 6, height: 30, paddingHorizontal: 12, borderRadius: radius.pill },
  dot: { width: 7, height: 7, borderRadius: 4 },
  body: { paddingHorizontal: layout.gutter, gap: space.xxl, marginTop: space.md },
  block: { gap: space.sm },
  week: { padding: space.lg, gap: space.lg },
  weekStats: { flexDirection: "row" },
  carousel: { paddingHorizontal: layout.gutter, gap: 12, paddingTop: space.sm },
  compact: { position: "absolute", top: 0, left: 0, right: 0 },
  compactRow: { flex: 1, alignItems: "center", justifyContent: "center" },
});
