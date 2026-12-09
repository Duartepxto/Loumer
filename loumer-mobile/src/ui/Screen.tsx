import { type ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNav } from "../nav/nav";
import { color, layout } from "../theme/tokens";
import { Ambient } from "./Ambient";
import { IconButton } from "./Button";
import { Glass } from "./Glass";
import { Txt } from "./Txt";

export function useTopInset() {
  const insets = useSafeAreaInsets();
  return Platform.OS === "web" ? Math.max(insets.top, 14) : insets.top;
}

/** Barra compacta que aparece em vidro quando o título grande sai do ecrã. */
function CompactBar({ title, scrollY, threshold, left, right }: { title: string; scrollY: SharedValue<number>; threshold: number; left?: ReactNode; right?: ReactNode }) {
  const top = useTopInset();
  const bg = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [threshold - 30, threshold], [0, 1], Extrapolation.CLAMP),
  }));
  const label = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [threshold - 10, threshold + 10], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrollY.value, [threshold - 10, threshold + 10], [6, 0], Extrapolation.CLAMP) }],
  }));
  return (
    <View pointerEvents="box-none" style={[styles.bar, { paddingTop: top, height: top + 52 }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, bg]}>
        <Glass style={[StyleSheet.absoluteFill, { borderWidth: 0, borderBottomWidth: StyleSheet.hairlineWidth }]} intensity={50} />
      </Animated.View>
      <View style={styles.barRow} pointerEvents="box-none">
        <View style={styles.side}>{left}</View>
        <Animated.View style={[styles.barTitle, label]} pointerEvents="none">
          <Txt variant="headline" numberOfLines={1}>
            {title}
          </Txt>
        </Animated.View>
        <View style={[styles.side, { alignItems: "flex-end" }]}>{right}</View>
      </View>
    </View>
  );
}

/**
 * Ecrã de separador com título grande. Ao fazer scroll o título dá lugar
 * a uma barra compacta translúcida; ao puxar para baixo o título cresce ligeiramente.
 */
export function TabScreen({
  title,
  right,
  children,
  subtitle,
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  subtitle?: ReactNode;
}) {
  const top = useTopInset();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const big = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(scrollY.value, [-120, 0], [1.08, 1], Extrapolation.CLAMP) },
      { translateX: interpolate(scrollY.value, [-120, 0], [10, 0], Extrapolation.CLAMP) },
    ],
    opacity: interpolate(scrollY.value, [0, 44], [1, 0], Extrapolation.CLAMP),
  }));
  return (
    <View style={styles.fill}>
      <Ambient scrollY={scrollY} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: top + 8, paddingBottom: layout.bottomInset + 20 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <Animated.View style={[{ transformOrigin: "left center" }, big]}>
            <Txt variant="largeTitle" accessibilityRole="header">
              {title}
            </Txt>
          </Animated.View>
          {right}
        </View>
        {subtitle && <View style={{ paddingHorizontal: layout.gutter, marginTop: 2 }}>{subtitle}</View>}
        {children}
      </Animated.ScrollView>
      <CompactBar title={title} scrollY={scrollY} threshold={48} />
    </View>
  );
}

/**
 * Ecrã empilhado (detalhe), com botão de voltar e título que aparece no scroll.
 * O conteúdo pode começar por um cabeçalho visual a toda a largura.
 */
export function StackScreen({
  title,
  children,
  right,
  threshold = 220,
  footer,
}: {
  title: string;
  children: (scrollY: SharedValue<number>) => ReactNode;
  right?: ReactNode;
  threshold?: number;
  footer?: ReactNode;
}) {
  const { pop } = useNav();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  return (
    <View style={styles.fill}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: layout.bottomInset + (footer ? 90 : 20) }}
        showsVerticalScrollIndicator={false}
      >
        {children(scrollY)}
      </Animated.ScrollView>
      <CompactBar
        title={title}
        scrollY={scrollY}
        threshold={threshold}
        left={<IconButton icon="chevronLeft" label="Voltar" onPress={pop} size={40} />}
        right={right}
      />
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: layout.gutter,
    minHeight: 48,
  },
  bar: { position: "absolute", top: 0, left: 0, right: 0 },
  barRow: { flex: 1, flexDirection: "row", alignItems: "center", paddingHorizontal: 12 },
  side: { width: 88 },
  barTitle: { flex: 1, alignItems: "center" },
});
