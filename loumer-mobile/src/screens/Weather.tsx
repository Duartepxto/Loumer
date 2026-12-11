import { ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useState, type ReactNode } from "react";
import { rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { useCountUp } from "../ui/CountUp";
import { Demo, Page, T } from "../ui/Kit";
import { LiquidGlass } from "../ui/LiquidGlass";
import { skyPhase, type Phase } from "../ui/SkyBackdrop";
import { ShaderSky } from "../ui/ShaderSky";
import { Tap } from "../ui/Tap";
import { WeatherIcon, type Sky } from "../ui/WeatherIcon";
import { useForecast } from "../data/weather";

/*
 * Meteorologia ao estilo do Tempo da Apple:
 * em cima, só o essencial (sítio, graus, céu); por baixo, as horas num cartão de vidro,
 * os 7 dias e os números do dia. Tudo dados de demonstração.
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
/** Pré-visualização: os cinco céus aprovados. */
const previews: [Sky, Phase, number][] = [
  ["sun", "day", 0.8], ["cloud", "day", 0.5], ["rain", "day", 0.5], ["sun", "night", 0], ["rain", "night", 0],
];
const phaseText: Record<Phase, string> = { day: "Dia", dusk: "Pôr do sol", night: "Noite", dawn: "Nascer do sol" };
const skyText: Record<Sky, string> = { sun: "Sol", part: "Sol e nuvens", cloud: "Nublado", rain: "Chuva" };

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
  // Previsão real do Open-Meteo; enquanto não chega (ou sem rede), mostra a demonstração.
  const f = useForecast();
  const temp = useCountUp(f?.temp ?? 11, { duration: 900, delay: 200 });
  // O céu do fundo segue o tempo de agora. Na demo, tocar no topo mostra os outros tempos.
  // O céu segue o tempo e a hora reais. Tocar no topo mostra os outros céus (pré-visualização);
  // depois do último volta ao céu real.
  const [preview, setPreview] = useState(-1);
  const real = skyPhase(f?.sunrise ?? "08:03", f?.sunset ?? "17:07");
  const [sky, phase, sunPos] = preview >= 0 ? previews[preview] : [f?.sky ?? "sun", real.phase, real.sun];
  const next = () => setPreview((i) => (i + 1 >= previews.length ? -1 : i + 1));
  const night = phase === "night";
  // Céus claros de dia (sol, nuvens, nublado): texto escuro. Chuva, noite e pôr do sol: texto claro com sombra.
  const bright = phase === "day" && sky !== "rain";
  const ink = bright ? "#10160F" : color.text;
  const ink2 = bright ? "rgba(16,22,15,0.72)" : "rgba(238,240,232,0.85)";
  const onSky = bright ? styles.onBright : styles.onSky;
  const hourRows: [string, Sky, number, boolean][] = f
    ? f.hours.map((h) => [h.label, h.sky, h.temp, !h.day])
    : hours.map(([l, k, t]) => [l, k, t, parseInt(l, 10) >= 18]);
  const dayRows: [string, Sky, number, number, number][] = f ? f.days.map((d) => [d.label, d.sky, d.rain, d.min, d.max]) : days;
  return (
    <Page backBg="transparent" right={f ? undefined : <Demo />}>
        <ShaderSky sky={sky} phase={phase} sun={sunPos} />
        <Tap onPress={next} scaleTo={0.98} accessibilityLabel="Pré-visualizar outro céu">
          <Animated.View entering={rise(0)} style={styles.hero}>
            <T s={30} w="600" ls={-0.02} c={ink} style={onSky}>{f?.place ?? "Braga"}</T>
            <T s={96} lh={100} w="300" ls={-0.04} num c={ink} style={[onSky, { marginLeft: 22 }]}>{Math.round(temp)}°</T>
            <T s={18} w="600" c={ink} style={onSky}>{night && sky === "sun" ? "Limpo" : night && sky === "part" ? "Pouco nublado" : skyText[sky]}</T>
            <T s={16} num c={ink2} style={onSky}>Máx. {f?.max ?? 13}°  Mín. {f?.min ?? 5}°</T>
            <T s={12} w="500" c={ink2} style={[onSky, { marginTop: 8 }]}>
              {preview >= 0 ? `Pré-visualização · ${skyText[sky]}, ${phaseText[phase].toLowerCase()} · toca para seguir` : f ? "Toca para pré-visualizar outros céus" : "Demo · toca para pré-visualizar outros céus"}
            </T>
          </Animated.View>
        </Tap>

        <View style={styles.body}>
          <Card label="Hoje" i={0}>
            <T s={15} style={styles.summary}>{f?.summary ?? "Sol até às 15h e nuvens ao fim da tarde. A melhor janela para rolar é das 10h às 15h."}</T>
            <View style={styles.hr} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
              {hourRows.map(([h, sky, t, dark], i) => (
                <View key={h} style={styles.hour}>
                  <T s={13} w={i === 0 ? "700" : "500"} c={i === 0 ? color.text : color.text2}>{h}</T>
                  <WeatherIcon sky={sky} size={24} night={dark} />
                  <T s={17} w="600" num>{t}°</T>
                </View>
              ))}
            </ScrollView>
          </Card>

          <Section title="7 dias" i={1}>
            <View style={styles.dayHead}>
              <T s={11} c={color.text2} style={{ flex: 1 }}> </T>
              <T s={11} c={color.text2} right style={{ width: 56 }}>Chuva</T>
              <T s={11} c={color.text2} right style={{ width: 80 }}>Mín. · Máx.</T>
            </View>
            {dayRows.map(([d, sky, rain, lo, hi]) => (
              <View key={d} style={[styles.day, styles.dayLine]}>
                <T s={16} w="600" style={{ width: 56 }}>{d}</T>
                <View style={{ flex: 1 }}>
                  <WeatherIcon sky={sky} />
                </View>
                <T s={15} w="600" num right c={rain >= 30 ? color.gps : "#58655B"} style={{ width: 56 }}>{rain} %</T>
                <T s={16} num right style={{ width: 80 }}>
                  <T s={16} num c={color.text2}>{lo}°</T>   {hi}°
                </T>
              </View>
            ))}
          </Section>

          <Animated.View entering={rise(0, 560)} style={styles.facts}>
            {f ? (
              <>
                <Fact label="Nascer do sol" value={f.sunrise} note="Hoje" />
                <Fact label="Pôr do sol" value={f.sunset} note="Hoje" />
                <Fact label="Chuva · 72 h" value={String(f.rain72h).replace(".", ",")} unit=" mm" note={f.nextRainDay ? `Próxima ${f.nextRainDay === "sábado" || f.nextRainDay === "domingo" ? "no" : "na"} ${f.nextRainDay}` : "Sem chuva prevista"} />
                <Fact label="Vento" value={String(f.windKmh)} unit=" km/h" note={`De ${f.windFrom}${f.windKmh < 12 ? ", fraco" : f.windKmh < 30 ? ", moderado" : ", forte"}`} />
                <Fact label="Humidade" value={String(f.humidity)} unit=" %" note={`Ponto de orvalho ${f.dewPoint}°`} />
                <Fact label="Sensação" value={String(f.feels)} unit="°" note={f.feels < f.temp ? "O vento arrefece um pouco" : "Igual à temperatura"} />
              </>
            ) : (
              <>
                <Fact label="Nascer do sol" value="08:03" note="Primeira luz às 07:35" />
                <Fact label="Pôr do sol" value="17:07" note="Luz até às 17:35" />
                <Fact label="Chuva · 72 h" value="0" unit=" mm" note="Próxima na segunda" />
                <Fact label="Vento" value="8" unit=" km/h" note="De nordeste, fraco" />
                <Fact label="Humidade" value="64" unit=" %" note="Ponto de orvalho 4°" />
                <Fact label="Sensação" value="9" unit="°" note="O vento arrefece um pouco" />
              </>
            )}
          </Animated.View>

          <T s={12} c="#58655B" center style={{ marginTop: 24 }}>{f ? "Previsão Open-Meteo" : "Previsão Open-Meteo · Exemplo (sem rede)"}</T>
          <T s={11} c="#4A564D" center style={{ marginTop: 6 }}>Chuva no vidro: "Heartfelt", de Martijn Steinrucken (BigWings), CC BY-NC-SA 3.0</T>
        </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  // Sombra escura atrás do texto do topo, para se ler em qualquer céu (sol claro ou noite).
  onSky: { textShadowColor: "rgba(0,0,0,0.55)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 },
  onBright: { textShadowColor: "rgba(255,255,255,0.45)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },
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
  dot: { width: 8, height: 8, borderRadius: 4 },
  facts: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18, marginTop: 26, paddingTop: 18, borderTopWidth: 1, borderTopColor: color.hairline },
});
