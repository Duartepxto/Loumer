import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { color, radius } from "../theme/tokens";
import { Icon, type IconName } from "./Icon";
import { Tap } from "./Tap";
import { Txt } from "./Txt";

type Variant = "primary" | "secondary" | "glass" | "danger" | "ghost";
type Size = "lg" | "md" | "sm";

const bg: Record<Variant, string> = {
  primary: color.accent,
  secondary: color.surface2,
  glass: "rgba(255,255,255,0.12)",
  danger: color.dangerSoft,
  ghost: "transparent",
};
const fg: Record<Variant, string> = {
  primary: color.onAccent,
  secondary: color.text,
  glass: color.text,
  danger: color.danger,
  ghost: color.accent,
};
const height: Record<Size, number> = { lg: 56, md: 48, sm: 36 };

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  style,
  disabled,
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel ?? label}
      scaleTo={0.96}
      feedback={variant === "primary" ? "medium" : "light"}
      style={[
        styles.base,
        { backgroundColor: bg[variant], minHeight: height[size], paddingHorizontal: size === "sm" ? 14 : 20 },
        variant === "glass" && styles.glass,
        style,
      ]}
    >
      <View style={styles.row}>
        {icon && <Icon name={icon} size={size === "sm" ? 16 : 20} tint={fg[variant]} strokeWidth={2} />}
        <Txt variant={size === "sm" ? "footnote" : "headline"} style={{ color: fg[variant], fontWeight: "700" }}>
          {label}
        </Txt>
      </View>
    </Tap>
  );
}

/** Botão redondo só com ícone, para controlos sobre o mapa ou cabeçalhos. */
export function IconButton({
  icon,
  onPress,
  label,
  size = 44,
  tint = color.text,
  background = color.glass,
  style,
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
  size?: number;
  tint?: string;
  background?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      scaleTo={0.9}
      feedback="select"
      hitSlop={6}
      style={[
        styles.icon,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
        style,
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.45)} tint={tint} strokeWidth={2} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  glass: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.22)",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  icon: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.hairlineStrong,
  },
});
