import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, type ReactNode } from "react";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { useCountUp } from "../ui/CountUp";
import { Demo, Page, T } from "../ui/Kit";
import { LiquidGlass } from "../ui/LiquidGlass";
import { WeatherIcon, type Sky } from "../ui/WeatherIcon";

/*
 * Meteorologia ao estilo do Tempo da Apple:
 * em cima, só o essencial (sítio, graus, estado do trilho);
 * por baixo, cartões de vidro, cada um com um tema. Tudo dados de demonstração.
 */

const hours: [string, Sky, number][] = [
  ["Agora", "sun", 11], ["12h", "sun", 12], ["13h", "sun", 13], ["14h", "sun", 13], ["15h", "part", 12], ["16h", "part", 11],
  ["17h", "cloud", 9], ["18h", "cloud", 8], ["19h", "cloud", 7], ["20h", "cloud", 7], ["21h", "cloud", 6], ["22h", "cloud", 6],
];
// dia, céu, chuva %, mín, máx
const days: [string, Sky, number, number, number][] = [
  ["Hoje", "sun", 0, 5, 13], ["Sex.", "part", 10, 6, 14], ["Sáb.", "sun", 0, 4, 13], ["Dom.", "cloud", 30, 7, 12],
  ["Seg.", "rain", 80, 9, 12], ["Ter.", "rain", 70, 8, 11], ["Qua.", "part", 20, 5, 12],
];
const WEEK_LO = 4;
const WEEK_HI = 14;
const zones = [
  { name: "Sameiro", ground: "Seco", tint: color.success, note: "Granito, drena depressa" },
  { name: "Bom Jesus", ground: "Seco", tint: color.success, note: "Raízes secas a partir das 11h" },
  { name: "Monte Frio", ground: "Húmido", tint: color.accent, note: "Pinhal à sombra, seca devagar" },
];

/** Cartão de vidro com um título pequeno em maiúsculas, como no Tempo da Apple. */
function Card({ label, children, i, style }: { label: string; children: ReactNode; i: number; style?: object }) {
  return (
    <Animated.View entering={rise(0, 250 + i * 70)} style={style}>
      <LiquidGlass radius={20} tint="rgba(22,29,24,0.42)" style={styles.card}>
        <T s={12} w="600" c={color.text2} ls={0.04} style={styles.cardLabel}>{label.toUpperCase()}</T>
        {children}
      </LiquidGlass>
    </Animated.View>
  );
}

/** Intervalo de temperatura do dia dentro da semana, a crescer da esquerda. */
function Range({ lo, hi, delay }: { lo: number; hi: number; delay: number }) {
  const g = useSharedValue(0);
  useEffect(() => {
    g.value = withDelay(delay, withTiming(1, { duration: 700, easing: designEase }));
  }, [g, delay]);
  const left = ((lo - WEEK_LO) / (WEEK_HI - WEEK_LO)) * 100;
  const width = ((hi - lo) / (WEEK_HI - WEEK_LO)) * 100;
  const st = useAnimatedStyle(() => ({ width: `${width * g.value}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: `${left}%`, borderRadius: 3, overflow: "hidden" }, st]}>
        <LinearGradient colors={["#7FC8E8", "#9BD77A", "#F2D13A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

/** Secção sem caixa, no estilo do resto da app: título e conteúdo separado por linhas finas. */
function Section({ title, children, i }: { title: string; children: ReactNode; i: number }) {
  return (
    <Animated.View entering={rise(0, 300 + i * 70)} style={{ marginTop: 26 }}>
      <T s={20} w="700" ls={-0.02} style={{ marginBottom: 4 }}>{title}</T>
      {children}
    </Animated.View>
  );
}

/** Um número com legenda, sem caixa. */
function Fact({ label, value, unit, note }: { label: string; value: string; unit?: string; note: string }) {
  return (
    <View style={{ width: "47%", gap: 2 }}>
      <T s={12} c={color.text2}>{label}</T>
      <T s={24} w="700" num ls={-0.03}>
        {value}
        {unit ? <T s={14} w="600" c={color.text2}>{unit}</T> : null}
      </T>
      <T s={12} c={color.text2}>{note}</T>
    </View>
  );
}

export function WeatherScreen() {
  const temp = useCountUp(11, { duration: 900, delay: 200 });
  return (
    <Page backBg="transparent" right={<Demo />}>
        {/* Céu de fundo: um azul-esverdeado escuro que se perde no fundo da app. */}
        <LinearGradient pointerEvents="none" colors={["#26393F", "#18241F", color.bg]} locations={[0, 0.5, 1]} style={styles.sky} />
        <Animated.View entering={rise(0)} style={styles.hero}>
          <T s={30} w="600" ls={-0.02}>Braga</T>
          <T s={96} lh={100} w="300" ls={-0.04} num style={{ marginLeft: 22 }}>{Math.round(temp)}°</T>
          <T s={18} w="600">Trilhos secos</T>
          <T s={16} num c={color.text2}>Máx. 13°  Mín. 5°</T>
        </Animated.View>

        <View style={styles.body}>
          <Card label="Hoje" i={0}>
            <T s={15} style={styles.summary}>Sol até às 15h e nuvens ao fim da tarde. A melhor janela para rolar é das 10h às 15h.</T>
            <View style={styles.hr} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
              {hours.map(([h, sky, t], i) => (
                <View key={h} style={styles.hour}>
                  <T s={13} w={i === 0 ? "700" : "500"} c={i === 0 ? color.text : color.text2}>{h}</T>
                  <WeatherIcon sky={sky} size={24} />
                  <T s={17} w="600" num>{t}°</T>
                </View>
              ))}
            </ScrollView>
          </Card>

          <Section title="7 dias" i={1}>
            {days.map(([d, sky, rain, lo, hi], i) => (
              <View key={d} style={[styles.day, i > 0 && styles.dayLine]}>
                <T s={16} w="600" style={{ width: 52 }}>{d}</T>
                <View style={{ width: 40, alignItems: "center" }}>
                  <WeatherIcon sky={sky} />
                  {rain >= 30 && <T s={11} w="700" num c={color.gps}>{rain} %</T>}
                </View>
                <T s={16} num right c={color.text2} style={{ width: 34 }}>{lo}°</T>
                <Range lo={lo} hi={hi} delay={500 + i * 50} />
                <T s={16} w="600" num right style={{ width: 34 }}>{hi}°</T>
              </View>
            ))}
          </Section>

          <Section title="Solo por zona" i={2}>
            {zones.map((z, i) => (
              <View key={z.name} style={[styles.zone, i > 0 && styles.dayLine]}>
                <View style={[styles.dot, { backgroundColor: z.tint }]} />
                <View style={{ flex: 1 }}>
                  <T s={16} w="600">{z.name}</T>
                  <T s={13} c={color.text2}>{z.note}</T>
                </View>
                <T s={16} w="600" c={z.tint}>{z.ground}</T>
              </View>
            ))}
          </Section>

          <Animated.View entering={rise(0, 560)} style={styles.facts}>
            <Fact label="Chuva · 72 h" value="0" unit=" mm" note="Próxima na segunda" />
            <Fact label="Vento" value="8" unit=" km/h" note="De nordeste, fraco" />
            <Fact label="Humidade do ar" value="64" unit=" %" note="O solo está mais seco" />
            <Fact label="Pôr do sol" value="17:07" note="Luz até às 16:45" />
          </Animated.View>

          <T s={12} c="#58655B" center style={{ marginTop: 24 }}>Previsão Open-Meteo e IPMA · solo estimado pelo Loumer · Demo</T>
        </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  sky: { position: "absolute", left: 0, right: 0, top: 0, height: 620 },
  hero: { alignItems: "center", marginTop: 4, marginBottom: 26 },
  body: { paddingHorizontal: 16 },
  card: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  cardLabel: { marginBottom: 8 },
  summary: { lineHeight: 21 },
  hr: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(238,240,232,0.18)", marginVertical: 12 },
  hour: { width: 50, alignItems: "center", gap: 10 },
  day: { flexDirection: "row", alignItems: "center", gap: 10, height: 48 },
  dayLine: { borderTopWidth: 1, borderTopColor: color.hairline },
  track: { flex: 1, height: 5, borderRadius: 3, backgroundColor: "rgba(238,240,232,0.12)" },
  zone: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  facts: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18, marginTop: 26, paddingTop: 18, borderTopWidth: 1, borderTopColor: color.hairline },
});
