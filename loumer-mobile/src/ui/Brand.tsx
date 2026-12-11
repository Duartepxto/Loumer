import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { color } from "../theme/tokens";
import { Txt } from "./Txt";

/**
 * Sinal do Loumer: um L de corrida em duas peças.
 * A haste cai inclinada e o pé corre para a direita; um corte em ângulo separa-os,
 * como duas peças de carbono. O L é também a primeira letra do nome: L + "oumer".
 */
export const LOGO_STEM = "M34 8 H54 L42 70 L22 76 Z";
export const LOGO_FOOT = "M46 76 L94 70 L88 92 H30 Z";

export function Logo({ size = 28, tint = color.accent }: { size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={LOGO_STEM} fill={tint} />
      <Path d={LOGO_FOOT} fill={tint} />
    </Svg>
  );
}

/** Letra do nome: Chakra Petch negrito itálico (cortes em ângulo, como o corte do L). */
export const WORD_FONT = "ChakraPetch_700Bold_Italic";

/** Estilo das letras "oumer" a seguir ao L (o tamanho vem do sinal). */
export function wordStyle(size: number) {
  const fontSize = size * 0.86;
  // O ficheiro já é negrito e itálico: não pedimos mais nada para o sistema não o "engrossar" à força.
  return { fontFamily: WORD_FONT, fontSize, lineHeight: fontSize * 1.05, letterSpacing: -fontSize * 0.02, fontWeight: "normal" as const, fontStyle: "normal" as const, paddingRight: 2 };
}

/** O nome completo: o L do sinal faz de primeira letra e segue-se "oumer". */
export function Wordmark({ size = 28, tint = color.accent, text = color.text }: { size?: number; tint?: string; text?: string }) {
  return (
    <View style={styles.word} accessibilityLabel="Loumer" accessibilityRole="header">
      <Logo size={size} tint={tint} />
      <Txt style={[wordStyle(size), { color: text, marginLeft: -size * 0.08, marginBottom: size * 0.02 }]}>oumer</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  word: { flexDirection: "row", alignItems: "flex-end" },
});
