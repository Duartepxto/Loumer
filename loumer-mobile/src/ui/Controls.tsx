import { useEffect, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { spring, timing } from "../theme/motion";
import { haptic } from "../theme/haptics";
import { color, radius } from "../theme/tokens";
import { Icon, type IconName } from "./Icon";
import { Tap } from "./Tap";
import { Txt } from "./Txt";

/* ---------- Chip ---------- */

export function Chip({
  label,
  selected,
  onPress,
  dot,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  dot?: string;
  icon?: IconName;
}) {
  const on = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    on.value = withTiming(selected ? 1 : 0, timing(200));
  }, [selected, on]);
  const bg = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [color.surface2, color.text]),
  }));
  return (
    <Tap onPress={onPress} feedback="select" scaleTo={0.94} accessibilityState={{ selected: !!selected }} accessibilityRole="button">
      <Animated.View style={[styles.chip, bg]}>
        {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
        {icon && <Icon name={icon} size={15} tint={selected ? color.bg : color.text2} strokeWidth={2.2} />}
        <Txt variant="footnote" style={{ color: selected ? color.bg : color.text, fontWeight: "600" }}>
          {label}
        </Txt>
      </Animated.View>
    </Tap>
  );
}

/* ---------- Segmented ---------- */

/** Controlo segmentado com um "polegar" que desliza para a opção escolhida. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const x = useSharedValue(0);
  const segment = width ? (width - 4) / options.length : 0;
  useEffect(() => {
    x.value = withSpring(index * segment, spring.snappy);
  }, [index, segment, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View
      style={[styles.segmented, style]}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
    >
      {width > 0 && <Animated.View style={[styles.thumb, { width: segment }, thumb]} />}
      {options.map((o) => (
        <Tap
          key={o.value}
          feedback="none"
          scaleTo={0.97}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => {
            if (o.value !== value) haptic.select();
            onChange(o.value);
          }}
          style={styles.segment}
        >
          <Txt variant="footnote" tone={o.value === value ? "text" : "text2"} style={{ fontWeight: "600" }}>
            {o.label}
          </Txt>
        </Tap>
      ))}
    </View>
  );
}

/* ---------- Spinner ---------- */

const ACircle = Animated.createAnimatedComponent(Circle);

export function Spinner({ size = 20, tint = color.text, thickness = 2.4 }: { size?: number; tint?: string; thickness?: number }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.linear }), -1, false);
  }, [turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 360}deg` }] }));
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Animated.View style={[{ width: size, height: size }, style]} accessibilityLabel="A carregar">
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={tint} strokeOpacity={0.2} strokeWidth={thickness} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={tint}
          strokeWidth={thickness}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c * 0.28} ${c}`}
        />
      </Svg>
    </Animated.View>
  );
}

/* ---------- Progress ring ---------- */

export function ProgressRing({
  progress,
  size = 64,
  thickness = 5,
  tint = color.accent,
  track = color.surface3,
}: {
  progress: number;
  size?: number;
  thickness?: number;
  tint?: string;
  track?: string;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(progress, timing(600));
  }, [progress, p]);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={thickness} fill="none" />
      <ACircle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={tint}
        strokeWidth={thickness}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${c} ${c}`}
        animatedProps={props}
      />
    </Svg>
  );
}

/* ---------- Badge ---------- */

export function Badge({
  label,
  tone = "neutral",
  icon,
}: {
  label: string;
  tone?: "neutral" | "accent" | "success" | "warning" | "danger";
  icon?: IconName;
}) {
  const map = {
    neutral: [color.surface2, color.text2],
    accent: [color.accentSoft, color.accent],
    success: [color.successSoft, color.success],
    warning: [color.warningSoft, color.warning],
    danger: [color.dangerSoft, color.danger],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon && <Icon name={icon} size={12} tint={fg} strokeWidth={2.4} />}
      <Txt variant="caption" style={{ color: fg }} tabular>
        {label}
      </Txt>
    </View>
  );
}

/** Indicação discreta de que os dados são de demonstração. */
export function DemoTag({ label = "Demonstração" }: { label?: string }) {
  return (
    <View style={styles.demo} accessibilityLabel={`${label}: dados de exemplo`}>
      <View style={styles.demoDot} />
      <Txt variant="overline" tone="text2">
        {label.toUpperCase()}
      </Txt>
    </View>
  );
}

export function DifficultyDot({ tint, size = 10 }: { tint: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tint,
        borderWidth: 2,
        borderColor: "rgba(0,0,0,0.35)",
      }}
    />
  );
}

/* ---------- Section header ---------- */

export function SectionHeader({
  title,
  action,
  onAction,
  style,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.section, style]}>
      <Txt variant="title3" accessibilityRole="header">
        {title}
      </Txt>
      {action && (
        <Tap onPress={onAction} feedback="select" hitSlop={10} style={styles.sectionAction}>
          <Txt variant="subhead" tone="accent" style={{ fontWeight: "600" }}>
            {action}
          </Txt>
          <Icon name="chevronRight" size={14} tint={color.accent} strokeWidth={2.4} />
        </Tap>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  segmented: {
    flexDirection: "row",
    backgroundColor: color.surface,
    borderRadius: radius.md,
    padding: 2,
    height: 36,
  },
  thumb: {
    position: "absolute",
    top: 2,
    bottom: 2,
    left: 2,
    borderRadius: radius.md - 2,
    backgroundColor: color.surface3,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.hairlineStrong,
  },
  segment: { flex: 1, alignItems: "center", justifyContent: "center" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    height: 22,
    borderRadius: radius.pill,
  },
  demo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  demoDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: color.warning },
  section: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  sectionAction: { flexDirection: "row", alignItems: "center", gap: 2 },
});
