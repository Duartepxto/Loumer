import { useEffect, useRef, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, ZoomIn, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Logo } from "../ui/Brand";
import { BigButton, Seg } from "../ui/Design";
import { Demo, Page, ProTag, T, fillImg } from "../ui/Kit";
import { Spinner } from "../ui/Morph";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { Ico } from "../ui/Kit";

const feats = [
  { t: "Fantasma", s: "O teu melhor ou um amigo, metro a metro.", d: ["M5 21V10a7 7 0 0 1 14 0v11l-2.5-2-2.3 2-2.2-2-2.2 2-2.3-2z"], eyes: true },
  { t: "Análise avançada", s: "Velocidade, travagem e linha em cada setor.", d: ["M3 20h18M6 16V9M11 16V5M16 16v-5M21 16v-8"] },
  { t: "Mapas offline", s: "Sameiro, Bom Jesus e Monte Frio sem rede.", d: ["M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z", "M12 9v6M9.5 12.5 12 15l2.5-2.5"] },
  { t: "Classificações completas", s: "Todos os tempos, não só o top 10.", d: ["M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"] },
];

/** Opção de plano: o contorno fica amarelo e o ponto cresce quando escolhida. */
function PlanOption({ on, onPress, title, sub, price, badge, h }: { on: boolean; onPress: () => void; title: string; sub?: string; price: string; badge?: string; h: number }) {
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    k.value = withTiming(on ? 1 : 0, { duration: 300, easing: designEase });
  }, [on, k]);
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <Tap onPress={onPress} scaleTo={0.98} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[styles.plan, { height: h, borderColor: on ? color.accent : color.hairline, backgroundColor: on ? color.surface : "transparent" }]}>
      <View style={[styles.radio, { borderColor: on ? color.accent : color.muted2, backgroundColor: on ? color.accent : "transparent" }]}>
        <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: color.bg }, dot]} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T s={16} w="700">{title}</T>
        {sub && <T s={13} num c={color.text2}>{sub}</T>}
      </View>
      <T s={17} w="700" num>{price}</T>
      {badge && (
        <View style={styles.badge}>
          <T s={11} w="800" c={color.onAccent}>{badge}</T>
        </View>
      )}
    </Tap>
  );
}

/** Página de venda do Pro: sobe de baixo. */
export function ProScreen() {
  const { push } = useNav();
  const top = useTopInset();
  const [plan, setPlan] = useState<"A" | "M">("A");
  const [r, setR] = useState<"idle" | "busy" | "none">("idle");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const restore = () => {
    if (r !== "idle") return;
    setR("busy");
    timers.current.push(setTimeout(() => setR("none"), 1400), setTimeout(() => setR("idle"), 3800));
  };
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 34 }}>
        <View style={{ height: 380 }}>
          <Animated.View entering={FadeIn.duration(800)} style={StyleSheet.absoluteFill}>
            <Image source={require("../../assets/design/serra-noite.jpg")} style={fillImg} resizeMode="cover" accessibilityLabel="Serra de noite com nevoeiro" />
          </Animated.View>
          <LinearGradient colors={["rgba(11,15,12,0)", "rgba(11,15,12,0)", color.bg]} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} />
          <View style={{ position: "absolute", left: 16, right: 16, bottom: 6, gap: 10 }}>
            <Animated.View entering={rise(0)} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Logo size={24} />
              <T s={22} w="800" italic ls={-0.04}>loumer</T>
              <View style={{ marginLeft: 4 }}>
                <ProTag />
              </View>
            </Animated.View>
            <Animated.View entering={rise(1)}>
              <T s={40} lh={40} w="800" ls={-0.04}>{"Corre contra\no teu fantasma."}</T>
            </Animated.View>
          </View>
        </View>
        <View style={{ marginTop: 22, marginHorizontal: 16 }}>
          {feats.map((f, i) => (
            <Animated.View key={f.t} entering={rise(i, 120)} style={{ flexDirection: "row", gap: 14, paddingVertical: 12 }}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color.accent} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                {f.d.map((d) => (
                  <Path key={d} d={d} />
                ))}
                {f.eyes && (
                  <>
                    <Circle cx={9.5} cy={10.5} r={1} fill={color.accent} />
                    <Circle cx={14.5} cy={10.5} r={1} fill={color.accent} />
                  </>
                )}
              </Svg>
              <View style={{ flex: 1, gap: 2 }}>
                <T s={16} w="600">{f.t}</T>
                <T s={14} c={color.text2}>{f.s}</T>
              </View>
            </Animated.View>
          ))}
        </View>
        <Animated.View entering={rise(4, 120)} style={{ gap: 10, marginTop: 18, marginHorizontal: 16 }} accessibilityRole="radiogroup">
          <PlanOption on={plan === "A"} onPress={() => setPlan("A")} title="Anual" sub="3,33 € por mês" price="39,99 €" badge="−44 %" h={68} />
          <PlanOption on={plan === "M"} onPress={() => setPlan("M")} title="Mensal" price="5,99 €" h={64} />
        </Animated.View>
        <Animated.View entering={rise(5, 120)} style={{ marginHorizontal: 16, marginTop: 28, alignItems: "center", gap: 12 }}>
          <BigButton label="Experimentar 14 dias grátis" height={58} style={{ alignSelf: "stretch" }} onPress={() => push({ name: "payment", id: plan })} />
          <Animated.View key={plan} entering={FadeIn.duration(300)}>
            <T s={13} num c={color.text2}>{plan === "A" ? "Depois 39,99 € por ano. Cancela quando quiseres." : "Depois 5,99 € por mês. Cancela quando quiseres."}</T>
          </Animated.View>
          <View style={{ flexDirection: "row", gap: 20 }}>
            <Tap onPress={restore} scaleTo={0.95} style={styles.small}>
              {r === "busy" && <Spinner tint="#A8B2AA" />}
              <T s={13} w="600" c="#A8B2AA">{r === "idle" ? "Restaurar compras" : r === "busy" ? "A procurar…" : "Nada para restaurar"}</T>
            </Tap>
            <Tap onPress={() => push({ name: "plans" })} scaleTo={0.95} style={styles.small}>
              <T s={13} w="600" c="#A8B2AA">Comparar planos</T>
            </Tap>
            <Tap onPress={() => push({ name: "settings" })} scaleTo={0.95} style={styles.small}>
              <T s={13} w="600" c="#A8B2AA">Termos</T>
            </Tap>
          </View>
        </Animated.View>
      </ScrollView>
      <View pointerEvents="box-none" style={[styles.top, { top: top + 10 }]}>
        <CloseBtn />
        <Demo c="#A8B2AA" />
      </View>
    </View>
  );
}

function CloseBtn() {
  const { pop } = useNav();
  return (
    <Tap onPress={pop} scaleTo={0.9} accessibilityLabel="Fechar" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
      <Ico n="close" size={16} sw={2.4} />
    </Tap>
  );
}

const rows: [string, string, string, string][] = [
  ["Gravar e tempos", "✓", "✓", "✓"],
  ["Condições e meteo", "✓", "✓", "✓"],
  ["Classificações", "Top 10", "Todas", "Todas"],
  ["Fantasma", "—", "✓", "✓"],
  ["Análise avançada", "—", "✓", "✓"],
  ["Mapas offline", "—", "✓", "✓"],
  ["Lou, o assistente", "5 / dia", "Sem limite", "Sem limite"],
  ["Garagem cinemática", "1 bike", "Sem limite", "Sem limite"],
  ["Riders na conta", "1", "1", "Até 5"],
];

function Cell({ v, pro, free }: { v: string; pro?: boolean; free?: boolean }) {
  const c = v === "—" ? color.muted2 : v === "✓" ? (pro ? color.accent : color.text) : free ? color.text2 : color.text;
  return (
    <T s={v === "✓" ? 15 : 13} w={pro ? (v === "✓" ? "800" : "600") : "500"} c={c} center>
      {v}
    </T>
  );
}

/** Comparar Grátis, Pro e Família. */
export function PlansScreen() {
  const { push } = useNav();
  const [per, setPer] = useState<"M" | "A">("A");
  const a = per === "A";
  const save = useAnimatedStyle(() => ({ opacity: withTiming(a ? 1 : 0.25, { duration: 300 }) }));
  return (
    <Page backBg="transparent" tabBar={false} right={<Demo />}>
      <View style={{ paddingHorizontal: 16 }}>
        <Animated.View entering={rise(0)}>
          <T s={34} w="800" ls={-0.035}>Planos</T>
        </Animated.View>
        <Animated.View entering={rise(1)} style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18 }}>
          <Seg value={per} onChange={setPer} bg={color.surface} style={{ flex: 1 }} options={[{ value: "M", label: "Mensal" }, { value: "A", label: "Anual" }]} />
          <Animated.View style={[styles.badgeInline, save]}>
            <T s={12} w="800" c={color.onAccent}>−44 %</T>
          </Animated.View>
        </Animated.View>
        <Animated.View entering={rise(2)} style={{ marginTop: 18 }}>
          <View style={styles.tr}>
            <T s={12} w="600" c={color.text2} style={styles.th}>Inclui</T>
            <T s={14} w="700" center style={styles.td}>Grátis</T>
            <View style={[styles.td, styles.proHead]}>
              <T s={14} w="800" c={color.onAccent} center>Pro</T>
            </View>
            <T s={14} w="700" center style={styles.td}>Família</T>
          </View>
          <View style={[styles.tr, styles.line]}>
            <T s={14} w="500" c={color.text2} style={styles.th}>Preço</T>
            <View style={styles.td}>
              <T s={14} w="700" num center>0 €</T>
            </View>
            <View style={[styles.td, styles.proCol]}>
              <Animated.View key={per} entering={rise(0)}>
                <T s={14} w="800" num center>{a ? "39,99 €" : "5,99 €"}</T>
                <T s={11} c={color.text2} center>{a ? "por ano" : "por mês"}</T>
              </Animated.View>
            </View>
            <View style={styles.td}>
              <Animated.View key={per} entering={rise(0)}>
                <T s={14} w="700" num center>{a ? "59,99 €" : "8,99 €"}</T>
                <T s={11} c={color.text2} center>{a ? "por ano" : "por mês"}</T>
              </Animated.View>
            </View>
          </View>
          {rows.map(([k, f, p, fam], i) => (
            <View key={k} style={[styles.tr, i < rows.length - 1 && styles.line]}>
              <T s={14} w="500" c={color.text2} style={styles.th}>{k}</T>
              <View style={styles.td}>
                <Cell v={f} free />
              </View>
              <View style={[styles.td, styles.proCol, i === rows.length - 1 && { borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }]}>
                <Cell v={p} pro />
              </View>
              <View style={styles.td}>
                <Cell v={fam} />
              </View>
            </View>
          ))}
        </Animated.View>
        <Animated.View entering={rise(3)} style={{ gap: 10, marginTop: 26 }}>
          <BigButton label="Escolher Pro" height={58} onPress={() => push({ name: "payment", id: per })} />
          <BigButton label="Escolher Família" kind="secondary" height={58} onPress={() => push({ name: "payment", id: `F${per}` })} />
          <T s={13} num c={color.text2} center style={{ marginTop: 4 }}>14 dias grátis em qualquer plano pago.</T>
        </Animated.View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  top: { position: "absolute", left: 8, right: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  plan: { borderRadius: 18, borderWidth: 2, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 14 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", right: 16, top: -10, backgroundColor: color.accent, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 6 },
  badgeInline: { backgroundColor: color.accent, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6 },
  small: { paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 6 },
  tr: { flexDirection: "row", alignItems: "stretch" },
  line: { borderBottomWidth: 1, borderBottomColor: color.hairline },
  th: { width: "37%", paddingVertical: 12, alignSelf: "center" },
  td: { width: "21%", paddingVertical: 12, justifyContent: "center" },
  proHead: { backgroundColor: color.accent, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  proCol: { backgroundColor: color.surface },
});
