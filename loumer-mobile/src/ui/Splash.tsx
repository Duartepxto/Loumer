import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  ReduceMotion,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { color } from "../theme/tokens";
import { ease } from "../theme/motion";
import { LOGO_FOOT, LOGO_STEM, wordStyle } from "./Brand";
import { Txt } from "./Txt";

const SIZE = 88;
const LETTERS = ["o", "u", "m", "e", "r"];
const fast = Easing.bezier(0.16, 1, 0.3, 1);

/** Uma letra de "oumer": sobe e aparece, uma a seguir à outra. */
function Letter({ ch, p, i }: { ch: string; p: SharedValue<number>; i: number }) {
  const st = useAnimatedStyle(() => {
    const k = Math.max(0, Math.min(1, p.value * 5 - i * 0.7));
    return { opacity: k, transform: [{ translateY: (1 - k) * 18 }, { skewX: `${(1 - k) * -12}deg` }] };
  });
  return (
    <Animated.View style={st}>
      <Txt style={[wordStyle(SIZE), { color: color.text, paddingRight: 0 }]}>{ch}</Txt>
    </Animated.View>
  );
}

/**
 * Ecrã de arranque.
 * A haste do L cai de cima e o pé entra pela direita; encaixam com um pequeno impacto,
 * e logo a seguir "oumer" escreve-se letra a letra. Depois abre para a app (cerca de 2 s).
 * Com "reduzir movimento" ligado, as animações saltam para o fim.
 */
export function Splash({ onDone }: { onDone: () => void }) {
  const stem = useSharedValue(0);
  const foot = useSharedValue(0);
  const hit = useSharedValue(0);
  const word = useSharedValue(0);
  const leave = useSharedValue(0);

  useEffect(() => {
    const rm = ReduceMotion.System;
    stem.value = withDelay(120, withTiming(1, { duration: 420, easing: fast, reduceMotion: rm }));
    foot.value = withDelay(170, withTiming(1, { duration: 420, easing: fast, reduceMotion: rm }));
    hit.value = withDelay(430, withSequence(withTiming(1, { duration: 90, reduceMotion: rm }), withTiming(0, { duration: 260, easing: ease.out, reduceMotion: rm })));
    word.value = withDelay(560, withTiming(1, { duration: 620, easing: ease.out, reduceMotion: rm }));
    leave.value = withDelay(1750, withTiming(1, { duration: 380, easing: ease.standard, reduceMotion: rm }, (done) => {
      if (done) runOnJS(onDone)();
    }));
  }, [stem, foot, hit, word, leave, onDone]);

  const stemSt = useAnimatedStyle(() => ({
    opacity: interpolate(stem.value, [0, 0.4, 1], [0, 1, 1]),
    transform: [{ translateY: (1 - stem.value) * -SIZE * 1.8 }, { translateX: (1 - stem.value) * SIZE * 0.35 }],
  }));
  const footSt = useAnimatedStyle(() => ({
    opacity: interpolate(foot.value, [0, 0.4, 1], [0, 1, 1]),
    transform: [{ translateX: (1 - foot.value) * SIZE * 2.2 }],
  }));
  const markSt = useAnimatedStyle(() => ({ transform: [{ scale: 1 + hit.value * 0.07 }] }));
  const tagSt = useAnimatedStyle(() => ({ opacity: interpolate(word.value, [0.6, 1], [0, 1]) }));
  const whole = useAnimatedStyle(() => ({
    opacity: 1 - leave.value,
    transform: [{ scale: 1 + leave.value * 0.06 }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, whole]} pointerEvents="none" accessibilityLabel="Loumer">
      <View style={styles.row}>
        <Animated.View style={[{ width: SIZE, height: SIZE }, markSt]}>
          <Animated.View style={[StyleSheet.absoluteFill, stemSt]}>
            <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100">
              <Path d={LOGO_STEM} fill={color.accent} />
            </Svg>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, footSt]}>
            <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100">
              <Path d={LOGO_FOOT} fill={color.accent} />
            </Svg>
          </Animated.View>
        </Animated.View>
        <View style={{ flexDirection: "row", marginLeft: -SIZE * 0.08, marginBottom: SIZE * 0.02 }}>
          {LETTERS.map((ch, i) => (
            <Letter key={ch} ch={ch} p={word} i={i} />
          ))}
        </View>
      </View>
      <Animated.View style={[styles.foot, tagSt]}>
        <Txt variant="caption" tone="text3">Braga · Downhill e Enduro</Txt>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: color.bg, alignItems: "center", justifyContent: "center", zIndex: 100 },
  row: { flexDirection: "row", alignItems: "flex-end" },
  foot: { position: "absolute", bottom: 64 },
});
