import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { color, interFamily, type as typeScale, type ColorName, type TypeVariant } from "../theme/tokens";

type Props = TextProps & {
  variant?: TypeVariant;
  tone?: ColorName;
  /** Números com largura fixa, para tempos e velocidades não saltarem. */
  tabular?: boolean;
  align?: "left" | "center" | "right";
};

/**
 * Todo o texto da app passa por aqui. No fim escolhe o ficheiro da Inter
 * que corresponde ao peso e ao itálico pedidos.
 */
export function Txt({ variant = "body", tone = "text", tabular, align, style, ...rest }: Props) {
  const flat = StyleSheet.flatten([
    typeScale[variant],
    { color: color[tone] },
    tabular && { fontVariant: ["tabular-nums"] },
    align && { textAlign: align },
    style,
  ]) as TextStyle;
  const fontFamily = flat.fontFamily ?? interFamily(flat.fontWeight, flat.fontStyle === "italic");
  // No Android, peso e itálico vêm do ficheiro; pedir outra vez faz o sistema imitar e estraga a letra.
  const final: TextStyle =
    Platform.OS === "android" ? { ...flat, fontFamily, fontWeight: undefined, fontStyle: undefined } : { ...flat, fontFamily };
  return <Text maxFontSizeMultiplier={1.6} {...rest} style={final} />;
}
