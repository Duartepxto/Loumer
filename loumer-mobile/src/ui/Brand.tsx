import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { color } from "../theme/tokens";
import { Txt } from "./Txt";

/**
 * Sinal do Loumer: o L é uma descida. A haste cai, a curva é uma berma
 * e o fim levanta como o lábio de um salto. Sempre inclinado, como o nome.
 */
export const LOGO_PATH = "M14 8 L38 8 L38 54 A14 14 0 0 0 52 68 L72 68 Q86 68 94 54 L90 92 L52 92 A38 38 0 0 1 14 54 Z";

export function Logo({ size = 28, tint = color.accent }: { size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size * (100 / 110)} viewBox="0 0 110 100">
      <Path d={LOGO_PATH} transform="translate(12 0) skewX(-12)" fill={tint} />
    </Svg>
  );
}

/** Sinal + "loumer" em itálico 900. */
export function Wordmark({ size = 28 }: { size?: number }) {
  const fontSize = size * 0.82;
  return (
    <View style={styles.word} accessibilityLabel="Loumer" accessibilityRole="header">
      <Logo size={size} />
      <Txt style={{ fontSize, lineHeight: fontSize * 1.1, letterSpacing: -fontSize * 0.06, fontWeight: "900", fontStyle: "italic", paddingRight: 2 }}>
        loumer
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  word: { flexDirection: "row", alignItems: "center", gap: 7 },
});
