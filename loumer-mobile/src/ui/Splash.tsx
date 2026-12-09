import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  ReduceMotion,
} from "react-native-reanimated";
import { color } from "../theme/tokens";
import { ease } from "../theme/motion";
import { Logo } from "./Brand";
import { Txt } from "./Txt";

const SIZE = 84;

/**
 * Ecrã de arranque do protótipo.
 * O L entra depressa da esquerda e deixa um rasto coral que encolhe (como uma bike a passar).
 * Depois aparece o nome e o ecrã abre para a app. Dura cerca de 1,6 s.
 * Com "reduzir movimento" ligado, as animações saltam para o fim.
 */
export function Splash({ onDone }: { onDone: () => void }) {
  const enter = useSharedValue(0);
  const word = useSharedValue(0);
  const leave = useSharedValue(0);

  useEffect(() => {
    const t = (ms: number) => ({ duration: ms, easing: ease.out, reduceMotion: ReduceMotion.System });
    enter.value = withDelay(120, withTiming(1, t(520)));
    word.value = withDelay(480, withTiming(1, t(420)));
    leave.value = withDelay(1250, withTiming(1, { ...t(380), easing: ease.standard }, (done) => {
      if (done) runOnJS(onDone)();
    }));
  }, [enter, word, leave, onDone]);

  const mark = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ translateX: (1 - enter.value) * -70 }],
  }));
  const trail = useAnimatedStyle(() => ({
    // O rasto nasce comprido e recolhe para dentro do L.
    opacity: enter.value < 1 ? 0.9 * (1 - enter.value * 0.6) : 0,
    transform: [{ translateX: (1 - enter.value) * -70 }, { scaleX: 1 - enter.value }],
  }));
  const name = useAnimatedStyle(() => ({
    opacity: word.value,
    transform: [{ translateX: (1 - word.value) * 16 }],
  }));
  const whole = useAnimatedStyle(() => ({
    opacity: 1 - leave.value,
    transform: [{ scale: 1 + leave.value * 0.08 }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, whole]} pointerEvents="none">
      <View style={styles.row}>
        <View style={{ width: SIZE, height: SIZE }}>
          <Animated.View style={[styles.trail, trail]} />
          <Animated.View style={mark}>
            <Logo size={SIZE} />
          </Animated.View>
        </View>
        <Animated.View style={name}>
          <Txt style={styles.word}>loumer</Txt>
        </Animated.View>
      </View>
      <Animated.View style={[styles.foot, name]}>
        <Txt variant="caption" tone="text3">Serra da Lousã · Downhill e Enduro</Txt>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: color.bg, alignItems: "center", justifyContent: "center", zIndex: 100 },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  trail: {
    position: "absolute",
    right: SIZE * 0.55,
    top: SIZE * 0.72,
    width: 160,
    height: 6,
    borderRadius: 3,
    backgroundColor: color.accent,
    transformOrigin: "right center",
  },
  word: { fontSize: 54, lineHeight: 64, fontWeight: "900", fontStyle: "italic", letterSpacing: -2.4, color: color.text },
  foot: { position: "absolute", bottom: 64 },
});
