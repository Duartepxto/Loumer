import { type ReactNode, type Ref } from "react";
import type { ViewNode } from "../nav/nav";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { spring } from "../theme/motion";
import { haptic } from "../theme/haptics";

const APressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style" | "children"> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Quanto o elemento encolhe ao toque. 0.97 para cartões, 0.92 para botões redondos. */
  scaleTo?: number;
  feedback?: "select" | "light" | "medium" | "heavy" | "none";
  /** Para medir o elemento (por exemplo, para o detalhe nascer dele). */
  ref?: Ref<ViewNode | null>;
};

/**
 * Superfície tocável. Cede ao dedo com uma mola e volta ao soltar,
 * para o toque parecer físico. Todos os elementos tocáveis da app passam por aqui.
 */
export function Tap({ children, style, scaleTo = 0.97, feedback = "light", onPressIn, onPressOut, onPress, disabled, ref, ...rest }: Props) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - scaleTo) * pressed.value }],
    opacity: 1 - pressed.value * 0.08,
  }));
  return (
    <APressable
      ref={ref as never}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      {...rest}
      onPressIn={(e) => {
        pressed.value = withSpring(1, spring.snappy);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.value = withSpring(0, spring.snappy);
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (feedback !== "none") haptic[feedback]();
        onPress?.(e);
      }}
      style={[style, animated, disabled && { opacity: 0.4 }]}
    >
      {children}
    </APressable>
  );
}
