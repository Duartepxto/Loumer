import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { clock } from "../data/demo";
import { useRecording } from "../state/recording";
import { haptic } from "../theme/haptics";
import { designEase } from "../theme/motion";
import { color, layout } from "../theme/tokens";
import { Tap } from "../ui/Tap";
import { LiquidGlass as Glass } from "../ui/LiquidGlass";
import { Txt } from "../ui/Txt";
import { useNav, type TabName } from "./nav";

/** Ícones da barra, desenhados para ela (traço 1,8). */
function TabIcon({ tab, tint }: { tab: TabName; tint: string }) {
  const p = { fill: "none", stroke: tint, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {tab === "home" && (
        <>
          <Path d="M3 11.5 12 4l9 7.5" {...p} />
          <Path d="M5.5 10v9.5h13V10" {...p} />
        </>
      )}
      {tab === "explore" && (
        <>
          <Path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z" {...p} />
          <Path d="M9 4v13.5M15 6.5V20" {...p} />
        </>
      )}
      {tab === "record" && (
        <>
          <Circle cx={12} cy={12} r={9.5} {...p} />
          <Circle cx={12} cy={12} r={5} fill={color.accent} />
        </>
      )}
      {tab === "activity" && <Path d="M3 12h4l3-7 4 14 3-7h4" {...p} />}
      {tab === "profile" && (
        <>
          <Circle cx={12} cy={8} r={4} {...p} />
          <Path d="M4 20.5c1.5-4 4.5-6 8-6s6.5 2 8 6" {...p} />
        </>
      )}
    </Svg>
  );
}

const items: { tab: TabName; label: string }[] = [
  { tab: "home", label: "Início" },
  { tab: "explore", label: "Explorar" },
  { tab: "record", label: "Gravar" },
  { tab: "activity", label: "Atividade" },
  { tab: "profile", label: "Perfil" },
];

const ITEM_W = 64;
const index0 = (t: TabName) => items.findIndex((i) => i.tab === t);

/** Ícone e nome de um separador, numa cor. */
function ItemFace({ tab, label, live, paused, tint }: { tab: TabName; label: string; live: boolean; paused: boolean; tint: string }) {
  return (
    <>
      <View>
        <TabIcon tab={tab} tint={tint} />
        {live && <LiveDot paused={paused} />}
      </View>
      <Txt tabular={live} numberOfLines={1} style={{ fontSize: 10, lineHeight: 12, fontWeight: "600", color: tint }}>
        {label}
      </Txt>
    </>
  );
}

/** Mostra o que tem dentro só quando a bolinha está por cima (mais perto = mais aceso). */
function Lit({ x, at, step, children }: { x: SharedValue<number>; at: number; step: number; children: ReactNode }) {
  const st = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, 1 - Math.abs(x.value - at) / (step * 0.6))) }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", gap: 4 }, st]}>
      {children}
    </Animated.View>
  );
}
const ITEM_H = 52;
const PAD = (64 - ITEM_H) / 2;
/** Mola sem ressalto: a pílula chega e para, nunca passa do sítio. */
const slide = { duration: 460, dampingRatio: 1, overshootClamping: true } as const;

function LiveDot({ paused }: { paused: boolean }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = paused
      ? withTiming(1)
      : withRepeat(withSequence(withTiming(0.35, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
  }, [paused, pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return <Animated.View style={[styles.live, { backgroundColor: paused ? color.text2 : color.accent }, style]} />;
}

/**
 * Barra de baixo: pílula escura com cinco destinos. Uma pílula mais clara
 * desliza para o separador ativo; o ativo fica amarelo.
 * Durante a gravação o separador Gravar mostra o tempo.
 */
export function TabBar() {
  const { tab, setTab, stack, popToRoot, barHidden } = useNav();
  const hidden = useSharedValue(0);
  useEffect(() => {
    hidden.value = withTiming(barHidden > 0 ? 1 : 0, { duration: 280, easing: designEase });
  }, [barHidden, hidden]);
  const slideAway = useAnimatedStyle(() => ({ opacity: 1 - hidden.value, transform: [{ translateY: hidden.value * 120 }] }));
  const rec = useRecording();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const barWidth = Math.min(width - 32, 400);
  // Mede-se a barra a sério: na web a app tem largura máxima e a janela pode ser maior.
  const [inner, setInner] = useState(barWidth);
  // Folga igual à volta (6 px) e cantos da bolinha a acompanhar a curva da barra (32 − 6 = 26).
  const step = (inner - PAD * 2 - ITEM_W) / (items.length - 1);
  const index = items.findIndex((i) => i.tab === tab);
  const x = useSharedValue(index * step);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready) {
      x.value = index * step;
      setReady(true);
    } else x.value = withSpring(index * step, slide);
  }, [index, step]); // eslint-disable-line react-hooks/exhaustive-deps
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const live = rec.phase === "recording" || rec.phase === "paused";

  return (
    <Animated.View pointerEvents={barHidden > 0 ? "none" : "box-none"} style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + layout.tabBarBottom - 18 }, slideAway]}>
      {/* Esbatido por trás da barra: o conteúdo desaparece suave em vez de ficar cortado. */}
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(11,15,12,0)", "rgba(11,15,12,0.82)", color.bg]}
        locations={[0, 0.45, 1]}
        style={{ position: "absolute", left: 0, right: 0, top: -48, bottom: -(Math.max(insets.bottom, 12) + layout.tabBarBottom) }}
      />
      <Glass radius={32} style={[styles.bar, { width: barWidth }]} onLayout={(e) => setInner(e.nativeEvent.layout.width)}>
        <Animated.View style={[styles.pill, pill]}>
          <Glass radius={26} tint="rgba(238,240,232,0.11)" strength={0.8} blur={false} style={StyleSheet.absoluteFill} />
        </Animated.View>
        {items.map((item) => {
          const active = item.tab === tab;
          const isLive = live && item.tab === "record";
          const label = isLive ? (rec.phase === "paused" ? "Pausa" : clock(rec.elapsed)) : item.label;
          return (
            <Tap
              key={item.tab}
              onPress={() => {
                haptic.select();
                if (active && stack.length) popToRoot();
                else setTab(item.tab);
              }}
              feedback="none"
              scaleTo={0.96}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={item.label}
              style={styles.item}
            >
              <ItemFace tab={item.tab} label={label} live={isLive} paused={rec.phase === "paused"} tint={color.text2} />
              {/* A versão amarela acende conforme a bolinha passa por cima. */}
              <Lit x={x} at={index0(item.tab) * step} step={step}>
                <ItemFace tab={item.tab} label={label} live={isLive} paused={rec.phase === "paused"} tint={color.accent} />
              </Lit>
            </Tap>
          );
        })}
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  bar: {
    height: layout.tabBarHeight,
    borderRadius: 32,
    paddingHorizontal: PAD,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pill: { position: "absolute", left: PAD, top: PAD, width: ITEM_W, height: ITEM_H, borderRadius: 26 },
  item: { width: ITEM_W, height: ITEM_H, alignItems: "center", justifyContent: "center", gap: 4 },
  live: { position: "absolute", top: -1, right: -3, width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: color.tabBar },
});
