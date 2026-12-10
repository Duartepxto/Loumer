import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useEffect } from "react";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { useCountUp } from "../ui/CountUp";
import { Demo, Page, T } from "../ui/Kit";
import { WeatherIcon, type Sky } from "../ui/WeatherIcon";

const hours: [string, Sky, number, number][] = [
  ["Agora", "sun", 11, 0], ["12h", "sun", 12, 0], ["13h", "sun", 13, 0], ["14h", "sun", 13, 0], ["15h", "part", 12, 5], ["16h", "part", 11, 5],
  ["17h", "cloud", 9, 10], ["18h", "cloud", 8, 10], ["19h", "cloud", 7, 15], ["20h", "cloud", 7, 20], ["21h", "cloud", 6, 25], ["22h", "cloud", 6, 30],
];
const days: [string, Sky, number, number, number, number, number][] = [
  // dia, céu, chuva %, mín, máx, início da barra %, largura %
  ["Hoje", "sun", 0, 5, 13, 17, 67], ["Seg.", "part", 10, 6, 14, 25, 67], ["Ter.", "cloud", 40, 8, 13, 42, 42], ["Qua.", "rain", 80, 9, 12, 50, 25],
  ["Qui.", "rain", 70, 8, 11, 42, 25], ["Sex.", "part", 20, 5, 12, 17, 58], ["Sáb.", "sun", 0, 4, 13, 8, 75],
];
const zones = [
  { name: "Sameiro", ground: "Seco", tint: color.success, on: 2, note: "Humidade do solo 18 % · granito, drena depressa" },
  { name: "Bom Jesus", ground: "Seco", tint: color.success, on: 3, note: "Humidade do solo 24 % · raízes secas a partir das 11h" },
  { name: "Monte Frio", ground: "Húmido", tint: color.accent, on: 6, note: "Humidade do solo 52 % · sombra de pinhal, seca devagar" },
];

/** Barra que cresce de baixo (chuva por hora). */
function RainBar({ pct, delay }: { pct: number; delay: number }) {
  const g = useSharedValue(0);
  useEffect(() => {
    g.value = withDelay(delay, withTiming(1, { duration: 600, easing: designEase }));
  }, [g, delay]);
  const st = useAnimatedStyle(() => ({ height: `${Math.max(2, pct) * g.value}%` }));
  return (
    <View style={{ width: 6, height: 30, borderRadius: 3, backgroundColor: color.hairline, justifyContent: "flex-end", overflow: "hidden" }}>
      <Animated.View style={[{ width: 6, backgroundColor: color.gps }, st]} />
    </View>
  );
}

/** Intervalo de temperatura do dia, a crescer da esquerda. */
function Range({ left, width, tint, delay }: { left: number; width: number; tint: string; delay: number }) {
  const g = useSharedValue(0);
  useEffect(() => {
    g.value = withDelay(delay, withTiming(1, { duration: 700, easing: designEase }));
  }, [g, delay]);
  const st = useAnimatedStyle(() => ({ width: `${width * g.value}%` }));
  return (
    <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: color.hairline }}>
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, left: `${left}%`, borderRadius: 3, backgroundColor: tint }, st]} />
    </View>
  );
}

export function WeatherScreen() {
  const temp = useCountUp(11, { duration: 900, delay: 200 });
  return (
    <Page backBg="transparent" tabBar={false} right={<Demo />}>
      <View style={{ paddingHorizontal: 16 }}>
        <Animated.View entering={rise(0)}>
          <T s={13} w="600" c={color.text2}>Braga · domingo, 14 dez · 11:20</T>
        </Animated.View>
        <Animated.View entering={rise(1)} style={styles.now}>
          <T s={96} lh={90} w="800" ls={-0.06} num>{Math.round(temp)}°</T>
          <View style={{ alignItems: "flex-end", gap: 2, paddingBottom: 8 }}>
            <T s={22} w="800">Seco</T>
            <T s={14} num c={color.text2}>máx. 13° · mín. 5°</T>
          </View>
        </Animated.View>
        <Animated.View entering={rise(2)} style={styles.window}>
          <View style={{ width: 4, alignSelf: "stretch", borderRadius: 2, backgroundColor: color.accent }} />
          <View style={{ flex: 1, gap: 2 }}>
            <T s={16} w="700">Melhor janela: hoje, 10h–15h</T>
            <T s={14} c={color.support}>A chuva volta na quarta. Aproveita o fim de semana.</T>
          </View>
        </Animated.View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 2, paddingHorizontal: 12, marginTop: 22 }}>
        {hours.map(([h, sky, t, rain], i) => (
          <Animated.View key={h} entering={rise(0, 150 + i * 30)} style={styles.hour}>
            <T s={13} w={i === 0 ? "700" : "500"} c={i === 0 ? color.text : color.text2}>{h}</T>
            <WeatherIcon sky={sky} />
            <T s={16} w="700" num>{t}°</T>
            <RainBar pct={rain} delay={500 + i * 30} />
            <T s={11} num c={color.text2}>{rain} %</T>
          </Animated.View>
        ))}
      </ScrollView>

      <View style={{ paddingHorizontal: 16 }}>
        <Animated.View entering={rise(0, 300)}>
          <T s={20} w="700" ls={-0.02} style={{ marginTop: 30, marginBottom: 4 }}>7 dias</T>
        </Animated.View>
        {days.map(([d, sky, rain, lo, hi, left, w], i) => (
          <Animated.View key={d} entering={rise(0, 350 + i * 40)} style={[styles.day, i < days.length - 1 && styles.line]}>
            <T s={15} w="600" style={{ width: 48 }}>{d}</T>
            <WeatherIcon sky={sky} />
            <T s={12} w="600" num c={rain >= 40 ? color.gps : "#58655B"} style={{ width: 40 }}>{rain} %</T>
            <Range left={left} width={w} tint={rain >= 40 ? "#6F8A99" : color.support} delay={600 + i * 40} />
            <T s={15} num right c={color.text2} style={{ width: 30 }}>{lo}°</T>
            <T s={15} w="700" num right style={{ width: 30 }}>{hi}°</T>
          </Animated.View>
        ))}

        <Animated.View entering={rise(0, 650)}>
          <T s={20} w="700" ls={-0.02} style={{ marginTop: 30 }}>Solo por zona</T>
        </Animated.View>
        {zones.map((z, i) => (
          <Animated.View key={z.name} entering={rise(0, 700 + i * 50)} style={[styles.zone, i < zones.length - 1 && styles.line]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
              <T s={16} w="600">{z.name}</T>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: z.tint }} />
                <T s={15} w="700">{z.ground}</T>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 3 }}>
              {Array.from({ length: 10 }, (_, k) => (
                <Animated.View key={k} entering={FadeIn.delay(900 + i * 50 + k * 30).duration(300)} style={{ flex: 1, height: 6, borderRadius: 2, backgroundColor: k < z.on ? z.tint : color.hairline }} />
              ))}
            </View>
            <T s={13} num c={color.text2}>{z.note}</T>
          </Animated.View>
        ))}

        <Animated.View entering={rise(0, 900)} style={styles.facts}>
          {[["Chuva · 72 h", "0 mm", ""], ["Vento", "8 km/h", " NE"], ["Humidade do ar", "64 %", ""], ["Pôr do sol", "17:07", ""]].map(([l, v, u]) => (
            <View key={l} style={{ width: "48%", gap: 2 }}>
              <T s={12} c={color.text2}>{l}</T>
              <T s={22} w="800" num>{v}{u ? <T s={14} w="600" c={color.text2}>{u}</T> : null}</T>
            </View>
          ))}
        </Animated.View>
        <Animated.View entering={rise(0, 1000)}>
          <T s={12} c="#58655B" style={{ marginTop: 22 }}>Previsão Open-Meteo e IPMA · solo estimado pelo Loumer · Demo</T>
        </Animated.View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  now: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 6 },
  window: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, backgroundColor: color.surface },
  hour: { width: 52, alignItems: "center", gap: 8 },
  day: { flexDirection: "row", alignItems: "center", gap: 8, height: 52 },
  line: { borderBottomWidth: 1, borderBottomColor: color.hairline },
  zone: { gap: 8, paddingVertical: 14 },
  facts: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18, marginTop: 24, paddingTop: 18, borderTopWidth: 1, borderTopColor: color.hairline },
});
