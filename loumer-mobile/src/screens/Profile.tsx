import { Image, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color, layout } from "../theme/tokens";
import { Medal } from "../ui/Art";
import { H2, Round, T, styles as kit } from "../ui/Kit";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { fillImg } from "../ui/Kit";
import { friends, rides } from "../data/demo";
import { initialsOf, useProfile } from "../state/profile";
import { useGarage } from "../state/garage";
import { useMyRides } from "../state/myRides";
import { timeColor } from "../theme/sectors";

const DAY = 86400000;
const day0 = (ts: number) => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Dias seguidos a rolar até hoje (ou até ontem, se hoje ainda não andaste) e a melhor série. */
function streaks(days: Set<number>) {
  const today = day0(Date.now());
  let cur = 0;
  for (let d = days.has(today) ? today : today - DAY; days.has(d); d -= DAY) cur++;
  let best = 0;
  let run = 0;
  let prev = 0;
  for (const d of [...days].sort((a, b) => a - b)) {
    run = prev && d - prev <= DAY * 1.5 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { cur, best };
}

/** Barra de desgaste de uma peça da bike. */
/** Foto da bike num pequeno estúdio escuro: luz de cima, chão e sombra, como na Garagem. */
function MiniStudio({ src }: { src: number }) {
  return (
    <>
      <LinearGradient colors={["#1C221E", "#0A0D0B"]} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={["rgba(255,255,255,0.10)", "rgba(255,255,255,0)"]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.7 }} style={StyleSheet.absoluteFill} />
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 34, backgroundColor: "#070908" }} />
      <View style={{ position: "absolute", left: "18%", right: "18%", bottom: 24, height: 10, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.75)" }} />
      <Image source={src} style={{ position: "absolute", left: "3%", top: -18, width: "94%", height: "118%" }} resizeMode="contain" />
    </>
  );
}

export function Wear({ label, value, pct, warn }: { label: string; value: string; pct: number; warn?: boolean }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <T s={13}>{label}</T>
        <T s={13} num w={warn ? "600" : "400"} c={warn ? color.accent : color.text2}>{value}</T>
      </View>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: color.hairline }}>
        <Animated.View entering={rise(0, 500)} style={{ width: `${pct}%`, height: 4, borderRadius: 2, backgroundColor: warn ? color.accent : "#58655B" }} />
      </View>
    </View>
  );
}

export function ProfileScreen() {
  const { push } = useNav();
  const top = useTopInset();
  const { width } = useWindowDimensions();
  const me = useProfile();
  const garage = useGarage();
  const mine = useMyRides();
  // Os dias em que andaste: as tuas gravações e as descidas de exemplo.
  const days = new Set([...mine.map((r) => day0(r.started)), ...rides.map((r) => day0(r.started))]);
  const { cur, best } = streaks(days);
  const today = day0(Date.now());
  const streak = Array.from({ length: 14 }, (_, i) => {
    const d = today - (13 - i) * DAY;
    return days.has(d) ? "on" : i === 13 ? "today" : "off";
  });
  const descents = mine.filter((r) => r.mode === "descida").length + rides.length;
  const dropKm = (mine.reduce((a, r) => a + r.dropM, 0) + rides.reduce((a, r) => a + r.dropM, 0)) / 1000;
  const pbs = rides.filter((r) => r.pr && r.deltaBest !== null).length;
  // Conquistas a partir do que fizeste; as que faltam ficam apagadas.
  const badges = [
    { fill: color.accent, label: "1", size: undefined, l: "Primeira descida", off: descents < 1 },
    { fill: color.text, label: "10", size: 18, l: "10 descidas", off: descents < 10 },
    { fill: timeColor.pb, label: "PB", size: 17, l: "Melhor pessoal", off: pbs < 1 },
    { fill: color.accent, label: "7", size: 18, l: "7 dias seguidos", off: best < 7 },
  ];
  // Depois de descer um pouco, faixa escura por trás dos botões do topo.
  const [scrolled, setScrolled] = useState(false);
  const cell = (width - 32 - 13 * 5) / 14;
  return (
    <View style={kit.fill}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const v = e.nativeEvent.contentOffset.y > 200;
          if (v !== scrolled) setScrolled(v);
        }}
        contentContainerStyle={{ paddingBottom: layout.bottomInset + 20 }}
      >
        <View style={{ height: 270 }}>
          <Image source={require("../../assets/design/perfil-serra.jpg")} style={fillImg} resizeMode="cover" accessibilityLabel="Serra ao anoitecer, hora azul" />
          <LinearGradient
            colors={["rgba(11,15,12,0.4)", "rgba(11,15,12,0)", "rgba(11,15,12,0)", color.bg]}
            locations={[0, 0.3, 0.6, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <Animated.View entering={rise(0)} style={[kit.pad, { marginTop: -64 }]}>
          <Animated.View entering={ZoomIn.duration(500).easing(designEase)} style={styles.avatar}>
            <T s={34} w="900" italic ls={-0.04} c={color.onAccent}>{initialsOf(me.name)}</T>
          </Animated.View>
          <View style={[styles.inline, { gap: 10, marginTop: 12 }]}>
            <T s={28} w="800" ls={-0.03} accessibilityRole="header">{me.name}</T>
          </View>
          <T s={15} c={color.text2} style={{ marginTop: 4 }}>{[me.zone, me.disciplines.join(" e "), me.bio].filter(Boolean).join(" · ")}</T>
          <View style={[styles.inline, { gap: 18, marginTop: 10 }]}>
            <Tap onPress={() => push({ name: "friends" })} scaleTo={0.96} feedback="select" style={{ paddingVertical: 6 }}>
              <T s={15} num><T s={15} w="700">{friends.length}</T> <T s={15} c={color.text2}>amigos</T></T>
            </Tap>
            <Tap onPress={() => push({ name: "editProfile", modal: true })} scaleTo={0.94} style={styles.edit}>
              <T s={14} w="600">Editar</T>
            </Tap>
          </View>
        </Animated.View>

        <Animated.View entering={rise(2)} style={styles.stats}>
          {[[String(descents), "", "Descidas"], [dropKm.toFixed(1).replace(".", ","), " km", "Desnível a descer"], [String(pbs), "", "Melhores pessoais"]].map(([v, u, l], i) => (
            <View key={l} style={{ flex: 1, gap: 2 }}>
              <T s={30} w="800" ls={-0.04} num c={i === 2 ? timeColor.pb : color.text}>
                {v}
                {u ? <T s={16} w="600" c={color.text2}>{u}</T> : null}
              </T>
              <T s={12} c={color.text2}>{l}</T>
            </View>
          ))}
        </Animated.View>

        <Animated.View entering={rise(3)} style={[kit.pad, { paddingTop: 28 }]}>
          <H2 right={<T s={13} c={color.text2}>Melhor: {best} {best === 1 ? "dia" : "dias"}</T>}>Série</H2>
          <View style={[styles.inline, { alignItems: "baseline", marginTop: 10 }]}>
            <T s={52} lh={52} w="800" ls={-0.05} num>{cur}</T>
            <T s={17} w="600">{cur === 1 ? "dia seguido a rolar" : "dias seguidos a rolar"}</T>
          </View>
          <View style={[styles.inline, { gap: 5, marginTop: 16 }]} accessibilityLabel={`Últimos 14 dias: ${streak.filter((x) => x === "on").length} com voltas`}>
            {streak.map((s, i) =>
              s === "today" ? (
                <View key={i} style={{ width: cell, height: 26, borderRadius: 5, borderWidth: 1.5, borderStyle: "dashed", borderColor: color.muted2 }} />
              ) : (
                <Animated.View
                  key={i}
                  entering={ZoomIn.delay(540 + i * 40).duration(350).easing(designEase)}
                  style={{ width: cell, height: 26, borderRadius: 5, backgroundColor: s === "on" ? color.accent : color.hairline }}
                />
              ),
            )}
          </View>
          <T s={13} c={color.text2} style={{ marginTop: 10 }}>Hoje conta com uma descida ou um passeio.</T>
        </Animated.View>

        <Animated.View entering={rise(4)} style={{ paddingTop: 32 }}>
          <View style={[kit.pad, { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }]}>
            <T s={20} w="700" ls={-0.02}>Garagem</T>
            <Tap onPress={() => push({ name: "addBike", modal: true })} scaleTo={0.94} hitSlop={8} style={{ paddingVertical: 8 }}>
              <T s={14} w="600" c={color.accent}>Adicionar</T>
            </Tap>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={296} decelerationRate="fast" contentContainerStyle={{ gap: 12, paddingHorizontal: 16, paddingTop: 14 }}>
            {garage.map((b, i) => (
              <Tap key={b.id} onPress={() => push({ name: "garage", id: b.id })} scaleTo={0.98} style={{ width: 284 }}>
                <View style={styles.studio}>
                  <MiniStudio src={i % 2 ? require("../../assets/design/v10-verde.png") : require("../../assets/design/v10-preta.png")} />
                </View>
                <View style={styles.bikeHead}>
                  <T s={17} w="700" numberOfLines={1} style={{ flexShrink: 1 }}>{b.name}</T>
                  <T s={13} num c={color.text2}>{b.kind} · {b.wheel}</T>
                </View>
                <T s={13} num c={color.text2} style={{ marginTop: 6 }}>{b.setup.frontPsi}/{b.setup.rearPsi} psi · SAG {b.setup.forkSag}/{b.setup.shockSag} %</T>
              </Tap>
            ))}
            {garage.length === 0 && (
              <Tap onPress={() => push({ name: "addBike", modal: true })} scaleTo={0.98} style={[styles.studio, styles.addBike]}>
                <T s={17} w="700">Adiciona a tua bike</T>
                <T s={13} lh={18} c={color.text2} center>Nome, rodas, pressões e suspensão. Fica guardada no telemóvel.</T>
              </Tap>
            )}
          </ScrollView>
        </Animated.View>

        <Animated.View entering={rise(5)} style={[kit.pad, { paddingTop: 32 }]}>
          <H2 right={<T s={13} num c={color.text2}>{badges.filter((b) => !b.off).length} de {badges.length}</T>}>Conquistas</H2>
          <View style={[styles.inline, { marginTop: 16, alignItems: "flex-start" }]}>
            {badges.map((b, i) => (
              <View key={b.l} style={styles.medal}>
                <Animated.View entering={ZoomIn.delay(700 + i * 70).duration(400).easing(designEase)}>
                  {/* Por ganhar: só o contorno. */}
                  <Medal fill={b.off ? undefined : b.fill} label={b.label} textSize={b.size} />
                </Animated.View>
                <T s={12} lh={15} center c={b.off ? color.text2 : color.text}>{b.l}</T>
              </View>
            ))}
          </View>
        </Animated.View>
      </ScrollView>

      {scrolled && (
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: top + 82 }}>
          <LinearGradient colors={[color.bg, color.bg, "rgba(11,15,12,0)"]} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
        </Animated.View>
      )}
      <View pointerEvents="box-none" style={[styles.topBtns, { top: top + 10 }]}>
        <Round n="users" label="Amigos" onPress={() => push({ name: "friends" })} />
        <Round n="gear" label="Definições" onPress={() => push({ name: "settings" })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  avatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: color.accent, borderWidth: 4, borderColor: color.bg, alignItems: "center", justifyContent: "center" },
  edit: { marginLeft: "auto", height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: color.surface3, justifyContent: "center" },
  stats: { flexDirection: "row", marginTop: 26, marginHorizontal: 16, paddingVertical: 18, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.hairline },
  studio: { height: 150, borderRadius: 20, overflow: "hidden", backgroundColor: "#050605" },
  bikeHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 12 },
  medal: { flex: 1, alignItems: "center", gap: 8 },
  addBike: { width: 284, alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 24, borderWidth: 1.5, borderStyle: "dashed", borderColor: "#2B352E", backgroundColor: "transparent" },
  topBtns: { position: "absolute", right: 16, flexDirection: "row", gap: 8 },
});
