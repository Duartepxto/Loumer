import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Copy, palette } from "./theme";

export function Wordmark() {
  return (
    <View style={styles.brand} accessibilityLabel="Loumer">
      <Svg width={34} height={34} viewBox="0 0 34 34" accessible={false}>
        <Path
          d="M4 23 14 9l4 6 3-4 9 12H4Z M13 23l5-8"
          fill="none"
          stroke={palette.accent}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
      <Copy style={styles.word}>Loumer</Copy>
    </View>
  );
}

export function GpsStatus({ fixed, label }: { fixed: boolean; label: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!fixed) return;
    let alive = true;
    const play = async () => {
      if ((await AccessibilityInfo.isReduceMotionEnabled()) || !alive) return;
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.55,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          damping: 13,
          stiffness: 220,
          mass: 0.8,
          useNativeDriver: true,
        }),
      ]).start();
    };
    void play().catch(() => undefined);
    return () => {
      alive = false;
      scale.stopAnimation();
      scale.setValue(1);
    };
  }, [fixed, scale]);
  return (
    <View style={styles.status}>
      <Animated.View
        style={[
          styles.dot,
          {
            backgroundColor: fixed ? palette.start : palette.accent,
            transform: [{ scale }],
          },
        ]}
      />
      <Copy style={styles.statusText}>{label}</Copy>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 7 },
  word: {
    fontSize: 24,
    lineHeight: 35,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  status: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 14, color: palette.quiet },
});
