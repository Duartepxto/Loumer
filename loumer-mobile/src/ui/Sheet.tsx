import { useEffect, useState, type ReactNode } from "react";
import { glassStyle } from "./LiquidGlass";
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { timing } from "../theme/motion";

/** Sobe e pousa sem ressalto (o design não tem nada elástico). */
const settle = { duration: 500, dampingRatio: 1, overshootClamping: true } as const;
import { color } from "../theme/tokens";

/**
 * Folha modal que sobe de baixo, com fundo escurecido.
 * Fecha ao tocar fora, ao arrastar para baixo ou pelo botão do conteúdo.
 */
export function Sheet({
  visible,
  onClose,
  children,
  dismissable = true,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Falso durante tarefas que não podem ser interrompidas. */
  dismissable?: boolean;
}) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const y = useSharedValue(height);
  const scrim = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      y.value = height;
      requestAnimationFrame(() => {
        y.value = withSpring(0, settle);
        scrim.value = withTiming(1, timing(260));
      });
    } else if (mounted) {
      scrim.value = withTiming(0, timing(220));
      y.value = withTiming(height, timing(260), (done) => {
        if (done) runOnJS(setMounted)(false);
      });
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = Gesture.Pan()
    .enabled(dismissable)
    .activeOffsetY(8)
    .onChange((e) => {
      y.value = Math.max(-24, y.value + e.changeY * (y.value < 0 ? 0.3 : 1));
    })
    .onEnd((e) => {
      if (y.value > 140 || e.velocityY > 900) runOnJS(onClose)();
      else y.value = withSpring(0, settle);
    });

  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const shade = useAnimatedStyle(() => ({ opacity: scrim.value }));

  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={() => {
      if (dismissable) onClose();
    }}>
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View style={[styles.fill, styles.scrim, shade]}>
          <Pressable
            style={styles.fill}
            accessibilityLabel="Fechar"
            onPress={() => dismissable && onClose()}
          />
        </Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View
            style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 24 }, sheet]}
            accessibilityViewIsModal
          >
            <View style={styles.handle} />
            {children}
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scrim: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(11,15,12,0.6)" },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxWidth: 520,
    alignSelf: "center",
    ...glassStyle(0.8),
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  handle: {
    alignSelf: "center",
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: color.muted2,
    marginBottom: 16,
  },
});
