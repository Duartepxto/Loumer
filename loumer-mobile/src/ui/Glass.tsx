import { type ReactNode } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { color } from "../theme/tokens";

/**
 * Material translúcido para elementos que flutuam sobre conteúdo:
 * pílula de navegação, barra de pesquisa, botões sobre o mapa.
 */
export function Glass({
  children,
  style,
  strong,
  intensity = 40,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  strong?: boolean;
  intensity?: number;
}) {
  const flat = StyleSheet.flatten(style) ?? {};
  const borderRadius = flat.borderRadius;
  const { flexDirection, alignItems, justifyContent, gap, padding, paddingHorizontal, paddingVertical, ...outer } = flat;
  const inner = { flexDirection, alignItems, justifyContent, gap, padding, paddingHorizontal, paddingVertical };
  return (
    <View style={[styles.base, outer]}>
      {Platform.OS === "android" ? null : (
        <BlurView intensity={intensity} tint="dark" style={[StyleSheet.absoluteFill, { borderRadius }]} />
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { borderRadius, backgroundColor: strong || Platform.OS === "android" ? color.glassStrong : color.glass },
        ]}
      />
      <View style={[styles.content, inner]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignSelf: "stretch" },
  base: {
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.hairlineStrong,
  },
});
