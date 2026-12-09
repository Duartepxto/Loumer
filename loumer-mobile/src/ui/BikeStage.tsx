import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from "react-native-svg";
import { spring } from "../theme/motion";
import { color } from "../theme/tokens";

const AEllipse = Animated.createAnimatedComponent(Ellipse);
const BIKE = require("../../assets/bike-bronze.png");
const RATIO = 900 / 460;

/**
 * Cenário de estúdio criado pela app para a bicicleta recortada:
 * luz de cima, chão com sombra e reflexo, e um brilho que passa de vez em quando.
 * Em modo interativo, a luz e a bicicleta seguem o dedo.
 */
export function BikeStage({ width, height, interactive = false }: { width: number; height: number; interactive?: boolean }) {
  const bikeW = Math.min(width * 0.86, (height * 0.62) * RATIO);
  const bikeH = bikeW / RATIO;
  const floorY = height * 0.78;

  const lx = useSharedValue(0); // -1..1
  const ly = useSharedValue(0);
  const sweep = useSharedValue(0);
  const enter = useSharedValue(0);

  useEffect(() => {
    enter.value = withDelay(120, withSpring(1, spring.gentle));
    sweep.value = withDelay(
      900,
      withRepeat(withSequence(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: 4200 }), withTiming(0, { duration: 0 })), -1),
    );
  }, [enter, sweep]);

  const pan = Gesture.Pan()
    .enabled(interactive)
    .minDistance(0)
    .onChange((e) => {
      lx.value = Math.max(-1, Math.min(1, (e.x / width) * 2 - 1));
      ly.value = Math.max(-1, Math.min(1, (e.y / height) * 2 - 1));
    })
    .onFinalize(() => {
      lx.value = withSpring(0, spring.gentle);
      ly.value = withSpring(0, spring.gentle);
    });

  const light = useAnimatedProps(() => ({
    cx: width / 2 + lx.value * width * 0.28,
    cy: height * 0.12 + ly.value * height * 0.12,
  }));
  const bike = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [
      { perspective: 800 },
      { translateX: interpolate(enter.value, [0, 1], [40, 0]) + lx.value * -6 },
      { rotateY: `${lx.value * 9}deg` },
      { rotateX: `${ly.value * -4}deg` },
      { scale: interpolate(enter.value, [0, 1], [0.94, 1]) },
    ],
  }));
  const reflection = useAnimatedStyle(() => ({
    opacity: enter.value * 0.16,
    transform: [{ translateX: lx.value * -6 }, { scaleY: -1 }],
  }));
  const shine = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(sweep.value, [0, 1], [-width * 0.8, width * 1.2]) }, { rotate: "18deg" }],
    opacity: interpolate(sweep.value, [0, 0.1, 0.9, 1], [0, 1, 1, 0]),
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width, height, overflow: "hidden", backgroundColor: color.bg }} accessibilityLabel="Bicicleta bronze no cenário da garagem">
        <LinearGradient colors={["#1B2125", "#121619", "#0A0D0F"]} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="spot" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#FFE6D8" stopOpacity={0.3} />
              <Stop offset="0.5" stopColor="#FF7F5C" stopOpacity={0.07} />
              <Stop offset="1" stopColor="#FF7F5C" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="floor" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#000" stopOpacity={0.75} />
              <Stop offset="1" stopColor="#000" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="pool" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.07} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <AEllipse rx={width * 0.62} ry={height * 0.7} fill="url(#spot)" animatedProps={light} />
          <Rect x={0} y={floorY} width={width} height={height - floorY} fill="#07090A" opacity={0.55} />
          <Ellipse cx={width / 2} cy={floorY + 6} rx={width * 0.46} ry={height * 0.07} fill="url(#pool)" />
          <Ellipse cx={width / 2} cy={floorY} rx={bikeW * 0.46} ry={10} fill="url(#floor)" />
        </Svg>
        <Animated.Image
          source={BIKE}
          resizeMode="contain"
          style={[styles.abs, { width: bikeW, height: bikeH, left: (width - bikeW) / 2, top: floorY + 2 }, reflection]}
        />
        <LinearGradient colors={["rgba(10,13,15,0)", color.bg]} locations={[0, 0.7]} style={[styles.abs, { left: 0, right: 0, top: floorY, bottom: 0 }]} pointerEvents="none" />
        <Animated.Image
          entering={FadeIn.duration(300)}
          source={BIKE}
          resizeMode="contain"
          style={[styles.abs, { width: bikeW, height: bikeH, left: (width - bikeW) / 2, top: floorY - bikeH + 4 }, bike]}
        />
        <Animated.View pointerEvents="none" style={[styles.shine, { height: height * 2, top: -height / 2 }, shine]}>
          <LinearGradient
            colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.07)", "rgba(255,255,255,0)"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  abs: { position: "absolute" },
  shine: { position: "absolute", left: 0, width: 90 },
});
