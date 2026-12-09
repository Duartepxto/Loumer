import { useEffect, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { clock } from "../data/demo";
import { useRecording } from "../state/recording";
import { spring } from "../theme/motion";
import { haptic } from "../theme/haptics";
import { color, layout, radius } from "../theme/tokens";
import { Glass } from "../ui/Glass";
import { Icon, type IconName } from "../ui/Icon";
import { Tap } from "../ui/Tap";
import { Txt } from "../ui/Txt";
import { useNav, type TabName } from "./nav";

const items: { tab: TabName; label: string; icon: IconName }[] = [
  { tab: "home", label: "Início", icon: "home" },
  { tab: "explore", label: "Explorar", icon: "explore" },
  { tab: "record", label: "Gravar", icon: "record" },
  { tab: "activity", label: "Atividade", icon: "activity" },
  { tab: "profile", label: "Perfil", icon: "profile" },
];

function LiveDot({ paused }: { paused: boolean }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = paused
      ? withTiming(1)
      : withRepeat(withSequence(withTiming(0.35, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
  }, [paused, pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View
      style={[styles.live, { backgroundColor: paused ? color.warning : color.danger }, style]}
    />
  );
}

function Item({
  item,
  active,
  onPress,
}: {
  item: (typeof items)[number];
  active: boolean;
  onPress: () => void;
}) {
  const rec = useRecording();
  const live = item.tab === "record" && (rec.phase === "recording" || rec.phase === "paused");
  const lift = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    lift.value = withSpring(active ? 1 : 0, spring.snappy);
  }, [active, lift]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + lift.value * 0.06 }] }));
  const tint = active ? color.text : color.text2;
  const label = live ? (rec.phase === "paused" ? "Pausa" : clock(rec.elapsed)) : item.label;
  return (
    <Tap
      onPress={onPress}
      feedback="none"
      scaleTo={0.88}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={live ? `Gravar, ${rec.phase === "paused" ? "em pausa" : "a gravar"} ${label}` : item.label}
      style={styles.item}
    >
      <Animated.View style={iconStyle}>
        <Icon
          name={item.icon}
          size={23}
          tint={live ? (rec.phase === "paused" ? color.warning : color.danger) : active && item.tab === "record" ? color.accent : tint}
          strokeWidth={active ? 2.1 : 1.8}
        />
        {live && <LiveDot paused={rec.phase === "paused"} />}
      </Animated.View>
      <Txt
        variant="caption"
        tabular={live}
        style={{ color: live ? (rec.phase === "paused" ? color.warning : color.danger) : tint, fontSize: 10.5, fontWeight: active ? "700" : "600" }}
        numberOfLines={1}
      >
        {label}
      </Txt>
    </Tap>
  );
}

/**
 * Pílula flutuante com cinco destinos. Uma bolha desliza para o separador ativo.
 * Fica sempre visível, incluindo durante a gravação, e mostra o tempo a decorrer.
 */
export function TabBar() {
  const { tab, setTab, stack, popToRoot } = useNav();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const barWidth = Math.min(width - 28, 400);
  const inner = barWidth - 12;
  const itemW = inner / items.length;
  const index = items.findIndex((i) => i.tab === tab);
  const x = useSharedValue(index * itemW);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready) {
      x.value = index * itemW;
      setReady(true);
    } else x.value = withSpring(index * itemW, spring.snappy);
  }, [index, itemW]); // eslint-disable-line react-hooks/exhaustive-deps
  const bubble = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, 8) + layout.tabBarBottom - 8 }]}
    >
      <Glass style={[styles.bar, { width: barWidth }]} intensity={55} strong>
        <View style={styles.inner} accessibilityRole="tablist">
          <Animated.View style={[styles.bubble, { width: itemW }, bubble]} />
          {items.map((item) => (
            <Item
              key={item.tab}
              item={item}
              active={item.tab === tab}
              onPress={() => {
                haptic.select();
                if (item.tab === tab && stack.length) popToRoot();
                else setTab(item.tab);
              }}
            />
          ))}
        </View>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  bar: {
    height: layout.tabBarHeight,
    borderRadius: radius.pill,
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 16,
  },
  inner: { flex: 1, flexDirection: "row", padding: 6 },
  bubble: {
    position: "absolute",
    top: 6,
    bottom: 6,
    left: 6,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  item: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  live: {
    position: "absolute",
    top: -2,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: color.bg,
  },
});
