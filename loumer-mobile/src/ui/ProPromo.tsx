import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { ZoomOut } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useNav } from "../nav/nav";
import { rise } from "../theme/motion";
import { color, layout } from "../theme/tokens";
import { LOGO_FOOT, LOGO_STEM } from "./Brand";
import { T } from "./Kit";
import { Tap } from "./Tap";

/**
 * Anúncio do Pro, ao estilo das ofertas do Spotify: um cartão grande e colorido,
 * uma promessa curta, um botão e as letras pequenas honestas (preço depois do teste).
 * Só aparece a quem ainda não é Pro; aqui é demonstração. Dá para fechar.
 */
export function ProPromo() {
  const { push } = useNav();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <Animated.View entering={rise(7)} exiting={ZoomOut.duration(220)} style={styles.wrap}>
      <Tap onPress={() => push({ name: "pro", modal: true })} scaleTo={0.98} style={styles.card} accessibilityLabel="Experimentar o Pro 14 dias grátis">
        <LinearGradient colors={["#F2D13A", "#C9B12A", "#5E5A1E"]} locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* O L do logo, enorme e cortado, como fundo do cartão. */}
        <Svg width={260} height={260} viewBox="0 0 100 100" style={styles.bigL}>
          <Path d={LOGO_STEM} fill="rgba(11,15,12,0.10)" />
          <Path d={LOGO_FOOT} fill="rgba(11,15,12,0.10)" />
        </Svg>
        <View style={styles.top}>
          <View style={styles.badge}>
            <T s={11} w="800" italic ls={0.04} c={color.accent}>LOUMER PRO</T>
          </View>
          <T s={10} w="700" ls={0.06} c="rgba(11,15,12,0.55)">EXEMPLO</T>
        </View>
        <T s={34} w="800" ls={-0.04} lh={36} c={color.onAccent} style={{ marginTop: 14 }}>
          14 dias de Pro{"\n"}por 0 €
        </T>
        <T s={15} lh={21} c="rgba(11,15,12,0.75)" style={{ marginTop: 8, maxWidth: 260 }}>
          Fantasma contra os amigos, análise por setor e mapas sem rede.
        </T>
        <View style={styles.cta}>
          <T s={15} w="800" c={color.accent}>Experimentar grátis</T>
        </View>
        <T s={11} lh={15} num c="rgba(11,15,12,0.6)" style={{ marginTop: 12 }}>
          Depois 5,99 € por mês. Cancela quando quiseres. Só para quem nunca experimentou o Pro.
        </T>
      </Tap>
      <Tap onPress={() => setOpen(false)} hitSlop={10} scaleTo={0.85} style={styles.close} accessibilityLabel="Fechar anúncio">
        <Svg width={12} height={12} viewBox="0 0 12 12">
          <Path d="M2 2l8 8M10 2l-8 8" stroke={color.onAccent} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      </Tap>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: layout.gutter, paddingTop: 22, paddingBottom: 22, borderTopWidth: 8, borderTopColor: "#101511" },
  card: { borderRadius: 24, overflow: "hidden", padding: 20, paddingBottom: 18 },
  bigL: { position: "absolute", right: -70, bottom: -60, transform: [{ rotate: "-6deg" }] },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingRight: 30 },
  badge: { backgroundColor: color.onAccent, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 4 },
  cta: { alignSelf: "flex-start", marginTop: 18, height: 46, paddingHorizontal: 22, borderRadius: 23, backgroundColor: color.onAccent, justifyContent: "center" },
  close: { position: "absolute", right: layout.gutter + 12, top: 22 + 14, width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(11,15,12,0.14)", alignItems: "center", justifyContent: "center" },
});
