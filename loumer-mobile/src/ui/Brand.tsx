import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { color } from "../theme/tokens";
import { Txt } from "./Txt";

/**
 * Sinal do Loumer: um L em itálico, inclinado para a frente.
 * Uma só forma cheia: lê-se a 16 px, funciona a preto e branco e sai do próprio nome.
 * A inclinação é a mesma do nome em itálico, para os dois parecerem da mesma família.
 */
export const LOGO_PATH = "M22 6 H36 L28 42 H54 L51 56 H11 Z";

export function Logo({ size = 26, tint = color.accent }: { size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path d={LOGO_PATH} fill={tint} />
    </Svg>
  );
}

/** Sinal + nome. O nome vai em minúsculas, itálico e pesado, como o sinal. */
export function Wordmark({ size = 26 }: { size?: number }) {
  return (
    <View style={styles.word} accessibilityLabel="Loumer" accessibilityRole="header">
      <Logo size={size} />
      <Txt
        variant="title3"
        style={{ fontSize: size * 0.8, lineHeight: size, letterSpacing: -size * 0.04, fontWeight: "900", fontStyle: "italic" }}
      >
        loumer
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  word: { flexDirection: "row", alignItems: "center", gap: 4 },
});
