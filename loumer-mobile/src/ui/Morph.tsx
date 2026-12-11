import { useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  ZoomIn,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { designEase } from "../theme/motion";
import { color } from "../theme/tokens";
import { T } from "./Kit";
import { Tap } from "./Tap";

export type MorphState = "idle" | "busy" | "ok" | "fail";
export const danger = "#FF5A5A";

const ACircle = Animated.createAnimatedComponent(Circle);
const APath = Animated.createAnimatedComponent(Path);

/** Roda a girar sem fim. */
export function Spin({ children, ms = 1000 }: { children: React.ReactNode; ms?: number }) {
  const r = useSharedValue(0);
  useEffect(() => {
    r.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1, false);
  }, [r, ms]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 360}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

/** Pequena roda de "a carregar". */
export function Spinner({ size = 14, tint = "currentColor" }: { size?: number; tint?: string }) {
  return (
    <Spin ms={800}>
      <Svg width={size} height={size} viewBox="0 0 20 20">
        <Circle cx={10} cy={10} r={7.5} fill="none" stroke={tint} strokeWidth={2.4} strokeLinecap="round" strokeDasharray="30 18" />
      </Svg>
    </Spin>
  );
}

/** Anel que se enche enquanto espera pela loja. */
function Ring({ ms }: { ms: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: ms, easing: Easing.out(Easing.quad) });
  }, [p, ms]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: 100.5 * (1 - p.value) }));
  return (
    <Spin>
      <Svg width={40} height={40} viewBox="0 0 40 40">
        <Circle cx={20} cy={20} r={16} fill="none" stroke="rgba(11,15,12,0.18)" strokeWidth={3.5} />
        <ACircle cx={20} cy={20} r={16} fill="none" stroke={color.onAccent} strokeWidth={3.5} strokeLinecap="round" strokeDasharray="100.5" animatedProps={props} transform="rotate(-90 20 20)" />
      </Svg>
    </Spin>
  );
}

/** Traço que se desenha (o certo e a cruz). */
function Draw({ d, len, tint, w, delay = 0 }: { d: string; len: number; tint: string; w: number; delay?: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 400, easing: designEase }));
  }, [p, delay]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }));
  return <APath d={d} fill="none" stroke={tint} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${len} ${len}`} animatedProps={props} />;
}

/**
 * Botão que se encolhe num círculo enquanto espera e depois abre com o resultado.
 * Os pagamentos são simulados: nada é cobrado.
 */
export function MorphButton({
  state,
  wide,
  labels,
  onPress,
  height = 60,
  busyMs = 1900,
  style,
}: {
  state: MorphState;
  /** Depois do resultado, o botão volta a alargar com texto. */
  wide: boolean;
  labels: { idle: string; ok?: string; fail?: string };
  onPress: () => void;
  height?: number;
  busyMs?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const round = state === "busy" || ((state === "ok" || state === "fail") && !wide);
  const k = useSharedValue(0);
  const shake = useSharedValue(0);
  useEffect(() => {
    k.value = withTiming(round ? 1 : 0, { duration: 500, easing: designEase });
  }, [round, k]);
  useEffect(() => {
    if (state === "fail" && !wide) {
      shake.value = withDelay(500, withSequence(withTiming(-5, { duration: 90 }), withTiming(5, { duration: 90 }), withTiming(-3, { duration: 90 }), withTiming(0, { duration: 90 })));
    }
  }, [state, wide, shake]);
  const [w, setW] = useStateWidth();
  const box = useAnimatedStyle(() => ({
    width: w.value ? w.value - (w.value - height) * k.value : "100%",
    backgroundColor: state === "fail" ? danger : color.accent,
    transform: [{ translateX: shake.value }],
  }));
  const label = state === "idle" ? labels.idle : state === "busy" ? "A confirmar" : state === "ok" ? labels.ok ?? "Feito" : labels.fail ?? "Tentar outra vez";
  return (
    <View style={[{ width: "100%", alignItems: "center" }, style]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Animated.View style={[{ height, borderRadius: height / 2, overflow: "hidden" }, box]}>
        <Tap onPress={onPress} disabled={state === "busy"} scaleTo={0.97} feedback="medium" accessibilityLabel={label} style={{ flex: 1, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 10 }}>
          {state === "idle" && (
            <T s={17} w="800" c={color.onAccent} numberOfLines={1}>
              {labels.idle}
            </T>
          )}
          {state === "busy" && <Ring ms={busyMs} />}
          {state === "ok" && (
            <Animated.View entering={ZoomIn.duration(350).easing(designEase)} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Svg width={26} height={26} viewBox="0 0 26 26">
                <Draw d="M5 13.5l5.5 5.5L21 7.5" len={30} tint={color.onAccent} w={3.2} />
              </Svg>
              {wide && labels.ok && (
                <T s={17} w="800" c={color.onAccent} numberOfLines={1}>
                  {labels.ok}
                </T>
              )}
            </Animated.View>
          )}
          {state === "fail" && (
            <Animated.View entering={ZoomIn.duration(350).easing(designEase)} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Svg width={22} height={22} viewBox="0 0 22 22">
                <Draw d="M5 5l12 12" len={20} tint={color.text} w={3} />
                <Draw d="M17 5L5 17" len={20} tint={color.text} w={3} delay={220} />
              </Svg>
              {wide && (
                <T s={17} w="800" numberOfLines={1}>
                  {labels.fail ?? "Tentar outra vez"}
                </T>
              )}
            </Animated.View>
          )}
        </Tap>
      </Animated.View>
    </View>
  );
}

function useStateWidth() {
  const w = useSharedValue(0);
  return [w, (v: number) => (w.value = v)] as const;
}
