import { StyleSheet } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

/**
 * Luz ambiente por trás do conteúdo: um brilho coral fraco em cima à direita
 * e um frio do lado esquerdo, como luz de fim de tarde na serra.
 * Move-se mais devagar do que o scroll, o que dá a sensação de estar mais longe (parallax).
 */
export function Ambient({ scrollY, height = 460 }: { scrollY?: SharedValue<number>; height?: number }) {
  const style = useAnimatedStyle(() => {
    const y = scrollY ? scrollY.value : 0;
    return {
      opacity: interpolate(y, [0, height], [1, 0.25], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(y, [-200, 0, height], [0, 0, -height * 0.35], Extrapolation.CLAMP) }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { height }, style]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="amb-warm" cx="88%" cy="0%" rx="75%" ry="60%" fx="88%" fy="0%">
            <Stop offset="0" stopColor="#FF7F5C" stopOpacity={0.2} />
            <Stop offset="0.55" stopColor="#FF7F5C" stopOpacity={0.05} />
            <Stop offset="1" stopColor="#FF7F5C" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="amb-cool" cx="0%" cy="35%" rx="70%" ry="55%" fx="0%" fy="35%">
            <Stop offset="0" stopColor="#5FA8A0" stopOpacity={0.1} />
            <Stop offset="1" stopColor="#5FA8A0" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#amb-cool)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#amb-warm)" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", top: 0, left: 0, right: 0 },
});
