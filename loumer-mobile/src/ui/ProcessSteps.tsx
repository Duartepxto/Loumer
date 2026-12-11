import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";
import { spring } from "../theme/motion";
import { color } from "../theme/tokens";
import { DrawnCheck } from "./ActionButton";
import { Spinner } from "./Controls";
import { Icon } from "./Icon";
import { Txt } from "./Txt";

export type StepState = "pending" | "active" | "done" | "failed";

function Marker({ state }: { state: StepState }) {
  if (state === "active") return <Spinner size={22} tint={color.accent} thickness={2.6} />;
  if (state === "done")
    return (
      <Animated.View entering={ZoomIn.springify().damping(12)} style={[styles.marker, { backgroundColor: color.success }]}>
        <DrawnCheck size={16} tint={color.onAccent} delay={60} />
      </Animated.View>
    );
  if (state === "failed")
    return (
      <Animated.View entering={ZoomIn.springify().damping(12)} style={[styles.marker, { backgroundColor: color.danger }]}>
        <Icon name="close" size={13} tint={color.onAccent} strokeWidth={3} />
      </Animated.View>
    );
  return <View style={[styles.marker, styles.pending]} />;
}

/**
 * Lista de passos de um processo longo (ex.: guardar uma descida).
 * Cada passo mostra se está à espera, a decorrer, concluído ou falhou.
 */
export function ProcessSteps({ steps, current, failed }: { steps: string[]; current: number; failed?: boolean }) {
  return (
    <View style={{ gap: 14 }} accessibilityLiveRegion="polite">
      {steps.map((label, i) => {
        const state: StepState =
          i < current ? "done" : i === current ? (failed ? "failed" : "active") : "pending";
        return (
          <Animated.View key={label} entering={FadeInDown.delay(i * 70).duration(260)} style={styles.row}>
            <View style={styles.markerBox}>
              <Marker state={state} />
            </View>
            <Txt
              variant="callout"
              tone={state === "pending" ? "text3" : state === "failed" ? "danger" : "text"}
              style={{ fontWeight: state === "active" ? "700" : "500" }}
            >
              {label}
            </Txt>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Grande círculo de sucesso que salta e desenha o visto. */
export function SuccessBadge({ size = 88 }: { size?: number }) {
  const s = useSharedValue(0.4);
  useEffect(() => {
    s.value = withSpring(1, spring.pop);
  }, [s]);
  const ring = useSharedValue(0);
  useEffect(() => {
    ring.value = withDelay(120, withSpring(1, spring.gentle));
  }, [ring]);
  const badge = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const halo = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - ring.value),
    transform: [{ scale: 1 + ring.value * 0.7 }],
  }));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: size / 2, backgroundColor: color.success },
          halo,
        ]}
      />
      <Animated.View
        style={[
          { width: size, height: size, borderRadius: size / 2, backgroundColor: color.success, alignItems: "center", justifyContent: "center" },
          badge,
        ]}
      >
        <DrawnCheck size={size * 0.5} tint={color.onAccent} delay={160} />
      </Animated.View>
    </View>
  );
}

export function FailureBadge({ size = 72 }: { size?: number }) {
  return (
    <Animated.View
      entering={ZoomIn.springify().damping(11)}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.dangerSoft, alignItems: "center", justifyContent: "center" }}
    >
      <Animated.View entering={FadeIn.delay(120)}>
        <Icon name="alert" size={size * 0.44} tint={color.danger} strokeWidth={2.2} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  markerBox: { width: 24, alignItems: "center" },
  marker: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  pending: { borderWidth: 2, borderColor: color.surface3 },
});
