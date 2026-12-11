import { useEffect, useRef, useState, type ReactNode } from "react";
import { BackHandler, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { ease, spring, timing } from "../theme/motion";
import { color } from "../theme/tokens";
import { ActivityScreen } from "../screens/Activity";
import { ExploreScreen } from "../screens/Explore";
import { HomeScreen } from "../screens/Home";
import { ProfileScreen } from "../screens/Profile";
import { RecordScreen } from "../screens/Record";
import { routes } from "./routes";
import { TabBar } from "./TabBar";
import { useHideTabBar, useNav, type Rect, type Route, type StackEntry, type TabName } from "./nav";

const order: TabName[] = ["home", "explore", "record", "activity", "profile"];

/**
 * O separador continua montado (guarda o estado), mas depois de sair do ecrã deixa de ser
 * desenhado: sem isto os cinco ecrãs e as suas animações eram pintados em cada imagem.
 */
function useDrawn(active: boolean, ms = 420) {
  const [drawn, setDrawn] = useState(active);
  useEffect(() => {
    if (active) {
      setDrawn(true);
      return;
    }
    const t = setTimeout(() => setDrawn(false), ms);
    return () => clearTimeout(t);
  }, [active, ms]);
  return drawn;
}

const screens: Record<TabName, () => ReactNode> = {
  home: () => <HomeScreen />,
  explore: () => <ExploreScreen />,
  record: () => <RecordScreen />,
  activity: () => <ActivityScreen />,
  profile: () => <ProfileScreen />,
};

function routeScreen(route: Route) {
  const make = routes[route.name];
  return make ? make(route) : null;
}

/** Mola das transições de página: firme, quase sem ressalto, para a geometria não passar do sítio. */
const pageSpring = { ...spring.smooth, damping: 30, stiffness: 260 };

/**
 * Separador mantido montado. Ao mudar de separador, os dois deslizam no mesmo eixo:
 * o novo entra pelo lado para onde foste na pílula e o antigo sai pelo outro.
 * É o padrão "eixo partilhado": diz ao cérebro onde fica cada ecrã.
 */
function TabLayer({ active, dir, children }: { active: boolean; dir: number; children: ReactNode }) {
  const v = useSharedValue(active ? 1 : 0);
  const side = useSharedValue(0);
  useEffect(() => {
    side.value = active ? dir : -dir;
    v.value = active ? withSpring(1, pageSpring) : withTiming(0, timing(200));
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(v.value, [0, 0.6, 1], [0, 0.9, 1], Extrapolation.CLAMP),
    transform: [
      { translateX: (1 - v.value) * side.value * 90 },
      { scale: interpolate(v.value, [0, 1], [0.965, 1], Extrapolation.CLAMP) },
    ],
  }));
  const drawn = useDrawn(active);
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, style, !drawn && styles.hidden]}
      pointerEvents={active ? "auto" : "none"}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
    >
      {children}
    </Animated.View>
  );
}

/**
 * O separador Gravar abre como um líquido a sair do botão da barra:
 * primeiro uma onda amarela e logo atrás o ecrã, ambos em círculo a crescer
 * a partir do botão. Ao sair, o círculo volta a fechar-se no botão.
 */
function RevealLayer({ active, size, children }: { active: boolean; size: { w: number; h: number } | null; children: ReactNode }) {
  const W = size?.w ?? 390;
  const H = size?.h ?? 844;
  const cx = W / 2;
  const cy = H - 62;
  // Raio que chega ao canto mais longe a partir do botão.
  const R = Math.hypot(Math.max(cx, W - cx), cy) + 20;
  const wave = useSharedValue(active ? 1 : 0);
  const show = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    if (active) {
      wave.value = 0;
      show.value = 0;
      wave.value = withTiming(1, { duration: 520, easing: ease.standard });
      show.value = withDelay(90, withTiming(1, { duration: 560, easing: ease.standard }));
    } else {
      show.value = withTiming(0, { duration: 320, easing: ease.standard });
      wave.value = withTiming(0, { duration: 360, easing: ease.standard });
    }
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tudo com transform e opacidade: a placa gráfica anima sem recalcular o ecrã do Gravar.
  const waveSt = useAnimatedStyle(() => ({
    opacity: interpolate(wave.value, [0, 0.15, 0.85, 1], [0, 1, 1, show.value >= 1 ? 0 : 1]),
    transform: [{ scale: Math.max(0.001, wave.value) }],
  }));
  const screenSt = useAnimatedStyle(() => ({
    opacity: interpolate(show.value, [0, 0.5, 1], [0, 0.6, 1]),
    transform: [{ translateY: (1 - show.value) * 40 }, { scale: interpolate(show.value, [0, 1], [1.04, 1]) }],
  }));
  const drawn = useDrawn(active, 400);
  return (
    <View
      style={[StyleSheet.absoluteFill, !drawn && styles.hidden]}
      pointerEvents={active ? "auto" : "none"}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
    >
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: cx - R, top: cy - R, width: R * 2, height: R * 2, borderRadius: R, backgroundColor: color.accent }, waveSt]} />
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color.bg }, screenSt]}>{children}</Animated.View>
    </View>
  );
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Detalhe que nasce de um cartão (transformação de contentor).
 * O contentor cresce do retângulo do cartão até ao ecrã inteiro, com os cantos a endireitar,
 * e o conteúdo aparece já a crescer lá dentro. Ao fechar faz o caminho inverso.
 * Arrastar da margem encolhe a página com o dedo; ao largar, ou volta ou regressa ao cartão.
 */
function ZoomLayer({
  entry,
  origin,
  size,
  cover,
  first,
}: {
  entry: StackEntry;
  origin: Rect;
  size: { w: number; h: number };
  cover: SharedValue<number>;
  first: boolean;
}) {
  const { remove, pop } = useNav();
  // Por cima de tudo: a barra de baixo sai enquanto o ecrã está aberto.
  useHideTabBar(!entry.closing);
  const p = useSharedValue(0);
  const drag = useSharedValue(0);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const W = size.w;
  const H = size.h;

  useEffect(() => {
    p.value = withSpring(1, pageSpring);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (entry.closing) {
      drag.value = withTiming(0, { duration: 380, easing: ease.standard });
      dragX.value = withTiming(0, { duration: 380, easing: ease.standard });
      dragY.value = withTiming(0, { duration: 380, easing: ease.standard });
      p.value = withTiming(0, { duration: 380, easing: ease.standard }, (done) => {
        if (done) runOnJS(remove)(entry.key);
      });
    }
  }, [entry.closing]); // eslint-disable-line react-hooks/exhaustive-deps

  useAnimatedReaction(
    () => p.value * (1 - drag.value * 0.6),
    (v) => {
      if (first) cover.value = v;
    },
  );

  const frame = useAnimatedStyle(() => {
    const t = Math.min(Math.max(p.value, 0), 1);
    const s = 1 - drag.value * 0.14;
    return {
      left: lerp(origin.x, 0, t),
      top: lerp(origin.y, 0, t),
      width: lerp(origin.w, W, t),
      height: lerp(origin.h, H, t),
      borderRadius: interpolate(t, [0, 1], [24, 0]) + drag.value * 120,
      backgroundColor: t < 0.5 ? color.surface : color.bg,
      transform: [{ translateX: dragX.value }, { translateY: dragY.value }, { scale: s }],
    };
  });

  const content = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0.05, 0.45], [0, 1], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(p.value, [0, 1], [origin.w / W, 1], Extrapolation.CLAMP) }],
  }));

  const edge = Gesture.Pan()
    .activeOffsetX(12)
    .failOffsetY([-14, 14])
    .onChange((e) => {
      drag.value = Math.min(Math.max(e.translationX / W, 0), 1);
      dragX.value = Math.max(0, e.translationX) * 0.35;
      dragY.value = e.translationY * 0.25;
    })
    .onEnd((e) => {
      if (drag.value > 0.22 || e.velocityX > 700) runOnJS(pop)();
      else {
        drag.value = withSpring(0, spring.snappy);
        dragX.value = withSpring(0, spring.snappy);
        dragY.value = withSpring(0, spring.snappy);
      }
    });

  return (
    <Animated.View style={[styles.zoom, frame]}>
      <Animated.View style={[styles.zoomContent, { width: W, height: H }, content]}>{routeScreen(entry.route)}</Animated.View>
      <GestureDetector gesture={edge}>
        <View style={styles.edge} />
      </GestureDetector>
    </Animated.View>
  );
}

/**
 * Detalhe sem origem conhecida: entra da direita, sai para a direita
 * e pode ser fechado arrastando a partir da margem esquerda.
 */
function SlideLayer({ entry, size, cover, first }: { entry: StackEntry; size: { w: number; h: number }; cover: SharedValue<number>; first: boolean }) {
  const width = size.w;
  const { remove, pop } = useNav();
  const x = useSharedValue(width);

  useEffect(() => {
    x.value = withSpring(0, pageSpring);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (entry.closing) {
      x.value = withTiming(width, timing(300), (done) => {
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
      else x.value = withSpring(0, pageSpring);
    });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.layer, style]}>
      {routeScreen(entry.route)}
      <GestureDetector gesture={edge}>
        <View style={styles.edge} />
      </GestureDetector>
    </Animated.View>
  );
}

/**
 * Ecrã que sobe de baixo (folhas grandes: partilhar, reportar, pagar...).
 * Entra a subir 64 px e a aparecer; sai a descer. Arrastar para baixo fecha.
 */
function ModalLayer({ entry, size, cover, first }: { entry: StackEntry; size: { w: number; h: number }; cover: SharedValue<number>; first: boolean }) {
  const { remove, pop } = useNav();
  // Por cima de tudo: a barra de baixo sai enquanto o ecrã está aberto.
  useHideTabBar(!entry.closing);
  const p = useSharedValue(0);
  const drag = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 500, easing: ease.standard });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (entry.closing) {
      p.value = withTiming(0, { duration: 300, easing: ease.standard }, (done) => {
        if (done) runOnJS(remove)(entry.key);
      });
    }
  }, [entry.closing]); // eslint-disable-line react-hooks/exhaustive-deps
  useAnimatedReaction(
    () => p.value * (1 - drag.value / size.h),
    (v) => {
      if (first) cover.value = v;
    },
  );
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.6], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: (1 - p.value) * (entry.closing ? size.h * 0.4 : 64) + drag.value }],
  }));
  const down = Gesture.Pan()
    .activeOffsetY(14)
    .failOffsetX([-14, 14])
    .onChange((e) => {
      drag.value = Math.max(0, drag.value + e.changeY);
    })
    .onEnd((e) => {
      if (drag.value > 160 || e.velocityY > 900) runOnJS(pop)();
      else drag.value = withSpring(0, pageSpring);
    });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.layer, style]}>
      {routeScreen(entry.route)}
      <GestureDetector gesture={down}>
        <View style={styles.grab} />
      </GestureDetector>
    </Animated.View>
  );
}

export function Shell() {
  const { tab, stack, pop, setTab, rootRef } = useNav();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [visited, setVisited] = useState<Set<TabName>>(() => new Set<TabName>(["home"]));
  const cover = useSharedValue(0);

  // Direção da mudança de separador: +1 para a direita na pílula, −1 para a esquerda.
  const prevTab = useRef(tab);
  const dir = useRef(1);
  if (prevTab.current !== tab) {
    dir.current = order.indexOf(tab) > order.indexOf(prevTab.current) ? 1 : -1;
    prevTab.current = tab;
  }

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

  // Profundidade: quando um detalhe abre, o separador por baixo recua, arredonda e escurece.
  const base = useAnimatedStyle(() => ({
    borderRadius: cover.value * 28,
    transform: [{ scale: 1 - cover.value * 0.07 }],
  }));
  const dim = useAnimatedStyle(() => ({ opacity: cover.value * 0.55 }));

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s && s.w === width && s.h === height ? s : { w: width, h: height }));
  };

  return (
    <View ref={rootRef} style={styles.root} onLayout={onLayout} collapsable={false}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.base, base]}>
        {order.map((name) =>
          visited.has(name) || name === tab ? (
            name === "record" ? (
              <RevealLayer key={name} active={name === tab} size={size}>
                {screens[name]()}
              </RevealLayer>
            ) : (
              <TabLayer key={name} active={name === tab} dir={dir.current}>
                {screens[name]()}
              </TabLayer>
            )
          ) : null,
        )}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, dim]} />
      </Animated.View>
      {size &&
        stack.map((entry, i) =>
          entry.route.modal ? (
            <ModalLayer key={entry.key} entry={entry} size={size} cover={cover} first={i === 0} />
          ) : entry.origin ? (
            <ZoomLayer key={entry.key} entry={entry} origin={entry.origin} size={size} cover={cover} first={i === 0} />
          ) : (
            <SlideLayer key={entry.key} entry={entry} size={size} cover={cover} first={i === 0} />
          ),
        )}
      <TabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { display: "none" },
  root: { flex: 1, backgroundColor: "#000", overflow: "hidden" },
  base: { overflow: "hidden", backgroundColor: color.bg },
  layer: {
    backgroundColor: color.bg,
    shadowColor: "#000",
    shadowRadius: 30,
    shadowOffset: { width: -8, height: 0 },
  },
  zoom: {
    position: "absolute",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.6,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 20 },
    elevation: 24,
  },
  zoomContent: { position: "absolute", left: 0, top: 0, transformOrigin: "left top" },
  edge: { position: "absolute", left: 0, top: 0, bottom: 0, width: 22 },
  grab: { position: "absolute", left: 80, right: 80, top: 0, height: 40 },
  dim: { backgroundColor: "#000" },
});
