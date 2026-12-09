import { Text, type TextProps } from "react-native";
import { color, type as typeScale, type ColorName, type TypeVariant } from "../theme/tokens";

type Props = TextProps & {
  variant?: TypeVariant;
  tone?: ColorName;
  /** Números com largura fixa, para tempos e velocidades não saltarem. */
  tabular?: boolean;
  align?: "left" | "center" | "right";
};

export function Txt({ variant = "body", tone = "text", tabular, align, style, ...rest }: Props) {
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[
        typeScale[variant],
        { color: color[tone] },
        tabular && { fontVariant: ["tabular-nums"] },
        align && { textAlign: align },
        style,
      ]}
    />
  );
}
