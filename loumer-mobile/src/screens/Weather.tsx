import { ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useState, type ReactNode } from "react";
import { rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { useCountUp } from "../ui/CountUp";
import { Demo, Page, T } from "../ui/Kit";
import { LiquidGlass } from "../ui/LiquidGlass";
import { SkyBackdrop } from "../ui/SkyBackdrop";
import { Tap } from "../ui/Tap";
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
const skies: Sky[] = ["sun", "part", "cloud", "rain"];
const skyText: Record<Sky, string> = { sun: "Sol · trilhos secos", part: "Sol e nuvens · trilhos secos", cloud: "Nublado · trilhos húmidos", rain: "Chuva · trilhos molhados" };
/** Estado previsto dos trilhos a partir da chuva do dia (estimativa da demo). */
function ground(rain: number) {
  if (rain >= 60) return { label: "Molhado", tint: color.gps };
  if (rain >= 30) return { label: "Húmido", tint: color.accent };
  return { label: "Seco", tint: color.success };
}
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
  // O céu do fundo segue o tempo de agora. Na demo, tocar no topo mostra os outros tempos.
  const [sky, setSky] = useState<Sky>("sun");
  const next = () => setSky((k) => skies[(skies.indexOf(k) + 1) % skies.length]);
  return (
    <Page backBg="transparent" right={<Demo />}>
        <SkyBackdrop sky={sky} />
        <Tap onPress={next} scaleTo={0.98} accessibilityLabel="Ver outro tempo (demonstração)">
          <Animated.View entering={rise(0)} style={styles.hero}>
            <T s={30} w="600" ls={-0.02}>Braga</T>
            <T s={96} lh={100} w="300" ls={-0.04} num style={{ marginLeft: 22 }}>{Math.round(temp)}°</T>
            <T s={18} w="600">{skyText[sky]}</T>
            <T s={16} num c={color.text2}>Máx. 13°  Mín. 5°</T>
            <T s={11} c="#7C887F" style={{ marginTop: 8 }}>Demo · toca para ver outro tempo</T>
          </Animated.View>
        </Tap>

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
            <View style={styles.dayHead}>
              <T s={11} c={color.text2} style={{ width: 52 + 34 + 20 }}> </T>
              <T s={11} c={color.text2} style={{ flex: 1 }}>Trilhos</T>
              <T s={11} c={color.text2} right style={{ width: 48 }}>Chuva</T>
              <T s={11} c={color.text2} right style={{ width: 72 }}>Mín. · Máx.</T>
            </View>
            {days.map(([d, sky, rain, lo, hi], i) => {
              const g = ground(rain);
              return (
                <View key={d} style={[styles.day, styles.dayLine]}>
                  <T s={16} w="600" style={{ width: 52 }}>{d}</T>
                  <View style={{ width: 34, alignItems: "center" }}>
                    <WeatherIcon sky={sky} />
                  </View>
                  <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 7 }}>
                    <View style={[styles.dot, { backgroundColor: g.tint }]} />
                    <T s={15} w="600" c={g.tint}>{g.label}</T>
                  </View>
                  <T s={15} w="600" num right c={rain >= 30 ? color.gps : "#58655B"} style={{ width: 48 }}>{rain} %</T>
                  <T s={15} num right style={{ width: 72 }}>
                    <T s={15} num c={color.text2}>{lo}°</T>  {hi}°
                  </T>
                </View>
              );
            })}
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
  hero: { alignItems: "center", marginTop: 4, marginBottom: 26 },
  body: { paddingHorizontal: 16 },
  card: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  cardLabel: { marginBottom: 8 },
  summary: { lineHeight: 21 },
  hr: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(238,240,232,0.18)", marginVertical: 12 },
  hour: { width: 50, alignItems: "center", gap: 10 },
  day: { flexDirection: "row", alignItems: "center", gap: 10, height: 48 },
  dayLine: { borderTopWidth: 1, borderTopColor: color.hairline },
  dayHead: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 6, paddingBottom: 6 },
  zone: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  facts: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18, marginTop: 26, paddingTop: 18, borderTopWidth: 1, borderTopColor: color.hairline },
});
