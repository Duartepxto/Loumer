import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { haptic } from "../theme/haptics";
import { designEase } from "../theme/motion";
import { color } from "../theme/tokens";
import { Tap } from "./Tap";
import { Txt } from "./Txt";

/** Mola sem ressalto, usada nos controlos que deslizam (pílula, thumb do segmentado). */
export const standard = { duration: 460, dampingRatio: 1, overshootClamping: true } as const;

/** Pílula de filtro: escura; escolhida fica clara com texto escuro. */
export function Pill({ label, on, onPress, children, accessibilityLabel }: { label?: string; on: boolean; onPress: () => void; children?: ReactNode; accessibilityLabel?: string }) {
  return (
    <Tap
      onPress={() => {
        haptic.select();
        onPress();
      }}
      feedback="none"
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[styles.pill, { backgroundColor: on ? color.text : color.surface }]}
    >
      {children}
      {label !== undefined && <Txt style={[styles.pillText, { color: on ? color.bg : color.text }]}>{label}</Txt>}
    </Tap>
  );
}

/** Segmentado: o thumb desliza para a opção escolhida. */
export function Seg<T extends string>({ value, options, onChange, style, bg = color.bg }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; style?: StyleProp<ViewStyle>; bg?: string }) {
  const [w, setW] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const seg = (w - 6) / options.length;
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = w ? withSpring(index * seg, standard) : 0;
  }, [index, seg, w, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={[styles.seg, { backgroundColor: bg }, style]} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="tablist">
      {w > 0 && <Animated.View style={[styles.thumb, { width: seg }, thumb]} />}
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Tap
            key={o.value}
            onPress={() => {
              haptic.select();
              onChange(o.value);
            }}
            feedback="none"
            scaleTo={0.97}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={styles.segItem}
          >
            <Txt style={[styles.segText, { color: on ? color.text : "#A8B2AA" }]}>{o.label}</Txt>
          </Tap>
        );
      })}
    </View>
  );
}

/** Interruptor 51 × 31: amarelo ligado, cinzento desligado. */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    k.value = withTiming(on ? 1 : 0, { duration: 320, easing: designEase });
  }, [on, k]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: k.value * 20 }] }));
  return (
    <Tap
      onPress={() => {
        haptic.select();
        onChange(!on);
      }}
      feedback="none"
      scaleTo={0.96}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      style={[styles.toggle, { backgroundColor: on ? color.accent : "#2B352E" }]}
    >
      <Animated.View style={[styles.knob, knob]} />
    </Tap>
  );
}

/** Linha de definição: texto à esquerda, interruptor à direita, linha fina por baixo. */
export function ToggleRow({ label, on, onChange, last }: { label: string; on: boolean; onChange: (v: boolean) => void; last?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.rowLine]}>
      <Txt style={styles.rowText}>{label}</Txt>
      <Toggle on={on} onChange={onChange} label={label} />
    </View>
  );
}

/** Botão grande do design: 52–58 px de altura, amarelo (principal) ou cinzento (secundário). */
export function BigButton({
  label,
  onPress,
  kind = "primary",
  height = 56,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary";
  height?: number;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const primary = kind === "primary";
  return (
    <Tap
      onPress={onPress}
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.big, { height, borderRadius: height / 2, backgroundColor: primary ? color.accent : color.surface3 }, style]}
    >
      {icon}
      <Txt style={{ fontSize: 16, lineHeight: 20, fontWeight: primary ? "700" : "600", color: primary ? color.onAccent : color.text }}>{label}</Txt>
    </Tap>
  );
}

const styles = StyleSheet.create({
  pill: { height: 34, paddingHorizontal: 14, borderRadius: 17, flexDirection: "row", alignItems: "center", gap: 6 },
  pillText: { fontSize: 14, lineHeight: 18, fontWeight: "600" },
  seg: { flexDirection: "row", padding: 3, borderRadius: 12, backgroundColor: color.bg },
  thumb: { position: "absolute", left: 3, top: 3, height: 34, borderRadius: 9, backgroundColor: "#2B352E" },
  segItem: { flex: 1, height: 34, alignItems: "center", justifyContent: "center" },
  segText: { fontSize: 14, lineHeight: 18, fontWeight: "600" },
  toggle: { width: 51, height: 31, borderRadius: 16, padding: 2 },
  knob: { width: 27, height: 27, borderRadius: 14, backgroundColor: color.text },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 56 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: color.surface3 },
  rowText: { fontSize: 16, lineHeight: 21, flex: 1, paddingRight: 12 },
  big: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
});
