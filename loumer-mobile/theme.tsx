import { Pressable, StyleSheet, Text, type TextProps } from "react-native";

export const palette = {
  ground: "#1C1410",
  panel: "#2A1D16",
  raised: "#36261D",
  line: "#574032",
  ink: "#FFF1DF",
  quiet: "#CEB49D",
  accent: "#E1B78E",
  onAccent: "#23160F",
  route: "#E0AA76",
  start: "#B1C99B",
  end: "#EDA18A",
  warning: "#FFB59C",
};

export function Copy({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.copy, style]} />;
}

export function Action({
  title,
  onPress,
  disabled,
  primary,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: "#77523b" }}
      style={({ pressed }) => [
        styles.action,
        primary && styles.primary,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Copy style={[styles.label, primary && styles.primaryLabel]}>
        {title}
      </Copy>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  copy: { color: palette.ink, fontSize: 15, lineHeight: 22 },
  action: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: palette.raised,
    justifyContent: "center",
    overflow: "hidden",
  },
  primary: { backgroundColor: palette.accent },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.44 },
  label: { fontSize: 14, fontWeight: "700", textAlign: "center" },
  primaryLabel: { color: palette.onAccent },
});
