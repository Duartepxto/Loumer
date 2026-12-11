import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutUp,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { spring, timing } from "../theme/motion";
import { haptic } from "../theme/haptics";
import { color, radius } from "../theme/tokens";
import { Spinner } from "./Controls";
import { Icon, type IconName } from "./Icon";
import { Tap } from "./Tap";
import { Txt } from "./Txt";

export type Phase = "idle" | "working" | "success" | "error";

/** Uma tarefa que vai avisando em que passo está. Lança um Error para falhar. */
export type Task = (step: (index: number) => void) => Promise<void>;

/** Simula uma tarefa por passos, para a demonstração. */
export function simulate(stepCount: number, opts: { ms?: number; failAt?: number; reason?: string } = {}): Task {
  const ms = opts.ms ?? 900;
  return async (step) => {
    for (let i = 0; i < stepCount; i++) {
      step(i);
      await new Promise((r) => setTimeout(r, ms + Math.random() * 250));
      if (opts.failAt === i) throw new Error(opts.reason ?? "Ocorreu um erro.");
    }
  };
}

const APath = Animated.createAnimatedComponent(Path);
const CHECK = "M5 12.5 9.5 17 19 7.5";
const CHECK_LEN = 22;

/** Visto que se desenha. */
export function DrawnCheck({ size = 22, tint, delay = 0 }: { size?: number; tint: string; delay?: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    const t = setTimeout(() => {
      p.value = withTiming(1, timing(420));
    }, delay);
    return () => clearTimeout(t);
  }, [p, delay]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: CHECK_LEN * (1 - p.value) }));
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <APath
        d={CHECK}
        stroke={tint}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={`${CHECK_LEN} ${CHECK_LEN}`}
        animatedProps={props}
      />
    </Svg>
  );
}

/**
 * Botão com estado. Ao tocar:
 *  1. passa a "a trabalhar", com um texto que muda em cada passo e uma barra de progresso;
 *  2. termina em sucesso (verde, visto desenhado) ou erro (abana, mostra a razão e permite repetir).
 * O sucesso só aparece quando a tarefa termina mesmo.
 */
export function ActionButton({
  label,
  icon,
  steps,
  task,
  successLabel,
  onSuccess,
  style,
  disabled,
  resetAfter = 1800,
}: {
  label: string;
  icon?: IconName;
  steps: string[];
  task: Task;
  successLabel: string;
  onSuccess?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  resetAfter?: number | null;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

  const tone = useSharedValue(0); // 0 idle, 1 working, 2 success, 3 error
  const progress = useSharedValue(0);
  const shake = useSharedValue(0);

  useEffect(() => {
    const target = { idle: 0, working: 1, success: 2, error: 3 }[phase];
    tone.value = withTiming(target, timing(280));
  }, [phase, tone]);

  useEffect(() => {
    if (phase === "working") progress.value = withTiming((step + 0.6) / steps.length, timing(700));
    if (phase === "success") progress.value = withTiming(1, timing(200));
    if (phase === "idle") progress.value = 0;
  }, [phase, step, steps.length, progress]);

  const container = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      tone.value,
      [0, 1, 2, 3],
      [color.accent, color.surface2, color.success, color.dangerSoft],
    ),
    transform: [{ translateX: shake.value }],
  }));
  const bar = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
    opacity: tone.value > 0.5 && tone.value < 1.5 ? 1 : 0,
  }));

  const start = async () => {
    if (phase === "working") return;
    setError(null);
    setStep(0);
    setPhase("working");
    try {
      await task((i) => alive.current && setStep(i));
      if (!alive.current) return;
      setPhase("success");
      haptic.success();
      onSuccess?.();
      if (resetAfter !== null) setTimeout(() => alive.current && setPhase("idle"), resetAfter);
    } catch (e) {
      if (!alive.current) return;
      setError(e instanceof Error ? e.message : String(e));
      setPhase("error");
      haptic.error();
      shake.value = withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(9, { duration: 70 }),
        withTiming(-6, { duration: 70 }),
        withTiming(3, { duration: 60 }),
        withSpring(0, spring.snappy),
      );
    }
  };

  const content =
    phase === "working" ? (
      <View style={styles.row}>
        <Spinner size={18} tint={color.text} />
        <Txt variant="headline" style={{ fontWeight: "600" }}>
          {steps[step] ?? steps[steps.length - 1]}
        </Txt>
      </View>
    ) : phase === "success" ? (
      <View style={styles.row}>
        <DrawnCheck tint={color.onAccent} />
        <Txt variant="headline" style={{ color: color.onAccent, fontWeight: "700" }}>
          {successLabel}
        </Txt>
      </View>
    ) : phase === "error" ? (
      <View style={styles.row}>
        <Icon name="alert" size={18} tint={color.danger} strokeWidth={2.2} />
        <Txt variant="headline" style={{ color: color.danger, fontWeight: "700" }}>
          Tentar de novo
        </Txt>
      </View>
    ) : (
      <View style={styles.row}>
        {icon && <Icon name={icon} size={20} tint={color.onAccent} strokeWidth={2.1} />}
        <Txt variant="headline" style={{ color: color.onAccent, fontWeight: "700" }}>
          {label}
        </Txt>
      </View>
    );

  const live = phase === "working" ? steps[step] : phase === "success" ? successLabel : phase === "error" ? error : label;

  return (
    <View style={[{ gap: 10 }, style]}>
      <Tap
        onPress={start}
        disabled={disabled || phase === "working" || phase === "success"}
        feedback={phase === "idle" ? "medium" : "none"}
        scaleTo={0.97}
        accessibilityLabel={live ?? label}
        accessibilityLiveRegion="polite"
        style={{ opacity: 1 }}
      >
        <Animated.View style={[styles.button, container]}>
          <Animated.View style={[styles.bar, bar]} />
          <Animated.View
            key={`${phase}-${phase === "working" ? step : 0}`}
            entering={FadeInDown.duration(220)}
            exiting={FadeOutUp.duration(160)}
          >
            {content}
          </Animated.View>
        </Animated.View>
      </Tap>
      {phase === "error" && error && (
        <Animated.View entering={FadeInDown.duration(220)} style={styles.error}>
          <Txt variant="footnote" tone="text2" align="center">
            {error}
          </Txt>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  bar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: color.accentSoft,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  error: { paddingHorizontal: 12 },
});
