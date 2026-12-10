import { useEffect } from "react";
import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from "react-native-svg";
import { designEase } from "../theme/motion";
import { color } from "../theme/tokens";

export type BikeShade = "verde" | "preta";

const photos: Record<BikeShade, number> = {
  verde: require("../../assets/design/v10-verde.png"),
  preta: require("../../assets/design/v10-preta.png"),
};

/** A foto tem 1600×1200; as rodas tocam no chão a 84,6 % da altura. */
const RATIO = 1200 / 1600;
const GROUND = 0.846;

/**
 * A bike num estúdio de cinema feito por nós (sem fotos de fundo):
 * foco de luz por trás, névoa a passar devagar, chão escuro com reflexo e sombra de contacto.
 * A bike entra a rolar um pouco da esquerda e assenta.
 */
export function BikePhoto({ shade, top }: { shade: BikeShade; top: number }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width, 440);
  const H = W * RATIO;
  const boxTop = top + 40;
  const floor = boxTop + H * GROUND;
  const heroH = floor + 46;

  const haze = useSharedValue(0);
  useEffect(() => {
    haze.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [haze]);
  const hazeSt = useAnimatedStyle(() => ({ transform: [{ translateX: -W * 0.25 + haze.value * W * 0.5 }], opacity: 0.5 + haze.value * 0.3 }));

  const roll = useSharedValue(0);
  useEffect(() => {
    roll.value = withDelay(150, withTiming(1, { duration: 1100, easing: designEase }));
  }, [roll]);
  const rollSt = useAnimatedStyle(() => ({ opacity: roll.value, transform: [{ translateX: (1 - roll.value) * -36 }] }));

  return (
    <View style={{ height: heroH, overflow: "hidden", backgroundColor: "#0A0E0B" }}>
      {/* Parede: escura em cima, um pouco mais clara junto ao chão. */}
      <LinearGradient colors={["#0A0E0B", "#141B16", "#1A221C"]} locations={[0, 0.7, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: floor }} />
      {/* Foco de luz atrás da bike e um brilho frio no canto. */}
      <Svg width={W} height={heroH} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="spot" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#E8E3D2" stopOpacity={0.2} />
            <Stop offset="0.55" stopColor="#E8E3D2" stopOpacity={0.05} />
            <Stop offset="1" stopColor="#E8E3D2" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="cool" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#6FA8FF" stopOpacity={0.12} />
            <Stop offset="1" stopColor="#6FA8FF" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="floorLight" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#DCE3DA" stopOpacity={0.1} />
            <Stop offset="1" stopColor="#DCE3DA" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="contact" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#000" stopOpacity={0.75} />
            <Stop offset="1" stopColor="#000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={W * 0.52} cy={boxTop + H * 0.48} rx={W * 0.62} ry={H * 0.5} fill="url(#spot)" />
        <Ellipse cx={W * 0.05} cy={top + 10} rx={W * 0.55} ry={H * 0.45} fill="url(#cool)" />
        {/* Chão */}
        <Rect x={0} y={floor} width={W} height={heroH - floor} fill="#0C110E" />
        <Ellipse cx={W * 0.5} cy={floor + 6} rx={W * 0.55} ry={34} fill="url(#floorLight)" />
        <Ellipse cx={W * 0.5} cy={floor + 2} rx={W * 0.46} ry={9} fill="url(#contact)" />
      </Svg>
      {/* Linha do horizonte, muito ténue. */}
      <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={["rgba(238,240,232,0)", "rgba(238,240,232,0.14)", "rgba(238,240,232,0)"]} style={{ position: "absolute", left: 0, right: 0, top: floor, height: 1 }} />
      {/* Névoa que passa devagar. */}
      <Animated.View pointerEvents="none" style={[{ position: "absolute", top: boxTop + H * 0.35, width: W * 1.5, height: H * 0.5 }, hazeSt]}>
        <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={["rgba(200,210,200,0)", "rgba(200,210,200,0.05)", "rgba(200,210,200,0)"]} style={StyleSheet.absoluteFill} />
      </Animated.View>

      <Animated.View style={[{ position: "absolute", left: (width > W ? 0 : 0), top: boxTop, width: W, height: H }, rollSt]}>
        {/* Reflexo no chão: a bike virada ao contrário, muito apagada. */}
        <View style={{ position: "absolute", left: 0, top: H * GROUND * 2 - H, width: W, height: H, opacity: 0.1, transform: [{ scaleY: -1 }] }}>
          <Image source={photos[shade]} style={{ width: W, height: H }} resizeMode="contain" />
        </View>
        <Animated.View key={shade} entering={FadeIn.duration(450)} style={StyleSheet.absoluteFill}>
          <Image source={photos[shade]} style={{ width: W, height: H }} resizeMode="contain" accessibilityLabel={`Bike de downhill ${shade}, de lado`} />
        </Animated.View>
      </Animated.View>
      {/* O reflexo desaparece para baixo e as margens escurecem (vinheta). */}
      <LinearGradient pointerEvents="none" colors={["rgba(12,17,14,0.2)", color.bg]} style={{ position: "absolute", left: 0, right: 0, top: floor + 4, bottom: 0 }} />
      <LinearGradient pointerEvents="none" start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={["rgba(10,14,11,0.55)", "rgba(10,14,11,0)", "rgba(10,14,11,0)", "rgba(10,14,11,0.55)"]} locations={[0, 0.18, 0.82, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}
