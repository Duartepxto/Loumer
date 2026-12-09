import { useEffect, useState, type ReactNode } from "react";
import { BackHandler, StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { spring, timing } from "../theme/motion";
import { color } from "../theme/tokens";
import { ActivityScreen } from "../screens/Activity";
import { ExploreScreen } from "../screens/Explore";
import { HomeScreen } from "../screens/Home";
import { ProfileScreen } from "../screens/Profile";
import { RecordScreen } from "../screens/Record";
import { RideScreen } from "../screens/Ride";
import { SetupScreen } from "../screens/Setup";
import { TrackScreen } from "../screens/Track";
import { TabBar } from "./TabBar";
import { useNav, type Route, type StackEntry, type TabName } from "./nav";

const screens: Record<TabName, () => ReactNode> = {
  home: () => <HomeScreen />,
  explore: () => <ExploreScreen />,
  record: () => <RecordScreen />,
  activity: () => <ActivityScreen />,
  profile: () => <ProfileScreen />,
};

function routeScreen(route: Route) {
  switch (route.name) {
    case "ride":
      return <RideScreen id={route.id} />;
    case "track":
      return <TrackScreen id={route.id} />;
    case "setup":
      return <SetupScreen />;
  }
}

/** Separador mantido montado; aparece com um fade e um ligeiro deslocamento. */
function TabLayer({ active, children }: { active: boolean; children: ReactNode }) {
  const v = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    v.value = withTiming(active ? 1 : 0, timing(active ? 260 : 140));
  }, [active, v]);
  const style = useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateY: interpolate(v.value, [0, 1], [10, 0]) }, { scale: interpolate(v.value, [0, 1], [0.985, 1]) }],
  }));
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents={active ? "auto" : "none"}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Ecrã de detalhe empilhado: entra da direita, sai para a direita
 * e pode ser fechado arrastando a partir da margem esquerda.
 */
function StackLayer({ entry, cover, first }: { entry: StackEntry; cover: SharedValue<number>; first: boolean }) {
  const { width } = useWindowDimensions();
  const { remove, pop } = useNav();
  const x = useSharedValue(width);

  useEffect(() => {
    x.value = withSpring(0, spring.smooth);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (entry.closing) {
      x.value = withTiming(width, timing(280), (done) => {
        if (done) runOnJS(remove)(entry.key);
      });
    }
  }, [entry.closing]); // eslint-disable-line react-hooks/exhaustive-deps

  useAnimatedReaction(
    () => x.value,
    (v) => {
      if (first) cover.value = 1 - v / width;
    },
  );
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
    shadowOpacity: interpolate(x.value, [0, width], [0.5, 0]),
  }));

  const edge = Gesture.Pan()
    .activeOffsetX(12)
    .failOffsetY([-14, 14])
    .onChange((e) => {
      x.value = Math.max(0, x.value + e.changeX);
    })
    .onEnd((e) => {
      if (x.value > width * 0.33 || e.velocityX > 800) runOnJS(pop)();
      else x.value = withSpring(0, spring.smooth);
    });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.layer, style]}>
      {routeScreen(entry.route)}
      <GestureDetector gesture={edge}>
        <View style={styles.edge} accessible={false} />
      </GestureDetector>
    </Animated.View>
  );
}

export function Shell() {
  const { tab, stack, pop, setTab } = useNav();
  const { width } = useWindowDimensions();
  const [visited, setVisited] = useState<Set<TabName>>(() => new Set<TabName>(["home"]));
  const cover = useSharedValue(0);

  useEffect(() => {
    setVisited((v) => (v.has(tab) ? v : new Set(v).add(tab)));
  }, [tab]);

  useEffect(() => {
    if (!stack.length) cover.value = withTiming(0, timing(200));
  }, [stack.length, cover]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (stack.some((e) => !e.closing)) {
        pop();
        return true;
      }
      if (tab !== "home") {
        setTab("home");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack, tab, pop, setTab]);

  const base = useAnimatedStyle(() => ({
    transform: [{ translateX: -cover.value * width * 0.22 }],
  }));
  const dim = useAnimatedStyle(() => ({ opacity: cover.value * 0.5 }));

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, base]}>
        {(Object.keys(screens) as TabName[]).map((name) =>
          visited.has(name) || name === tab ? (
            <TabLayer key={name} active={name === tab}>
              {screens[name]()}
            </TabLayer>
          ) : null,
        )}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, dim]} />
      </Animated.View>
      {stack.map((entry, i) => (
        <StackLayer key={entry.key} entry={entry} cover={cover} first={i === 0} />
      ))}
      <TabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg, overflow: "hidden" },
  layer: {
    backgroundColor: color.bg,
    shadowColor: "#000",
    shadowRadius: 30,
    shadowOffset: { width: -8, height: 0 },
  },
  edge: { position: "absolute", left: 0, top: 0, bottom: 0, width: 22 },
  dim: { backgroundColor: "#000" },
});
