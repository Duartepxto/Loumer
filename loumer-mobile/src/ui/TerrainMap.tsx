import { forwardRef, useEffect, useImperativeHandle, useMemo } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import { bbox, smoothPath } from "../data/geo";
import type { Track } from "../data/demo";
import { MAP_H, MAP_W, getContours, places, river, roads } from "../data/terrain";
import { spring } from "../theme/motion";
import { haptic } from "../theme/haptics";
import { color, difficulty } from "../theme/tokens";
import { Tap } from "./Tap";
import { DrawPath } from "./Trace";
import { Txt } from "./Txt";

const ACircle = Animated.createAnimatedComponent(Circle);
const FONT = Platform.select({ web: "Inter, system-ui, sans-serif", default: undefined });
/** Posição do rider no mapa de demonstração. */
const ME = { x: 520, y: 1110 };

/** Zoom mínimo: o suficiente para ver as cinco pistas e os nomes num telemóvel de 375 px. */
const MIN_SCALE = 0.55;

export type MapHandle = {
  focus: (track: Track) => void;
  fitAll: (tracks: Track[]) => void;
  locate: () => void;
};

type Props = {
  tracks: Track[];
  selected: string | null;
  onSelect: (id: string) => void;
  width: number;
  height: number;
  /** Zona visível acima da folha e abaixo da pesquisa, para centrar a câmara. */
  viewport: { top: number; bottom: number };
};

function Pulse() {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 2000 }), -1, false);
  }, [p]);
  const props = useAnimatedProps(() => ({ r: 10 + p.value * 26, opacity: 0.45 * (1 - p.value) }));
  return <ACircle cx={ME.x} cy={ME.y} fill={color.accent} animatedProps={props} />;
}

/**
 * Mapa topográfico de demonstração: relevo, rio, estradas e pistas.
 * Arrasta para mover, junta os dedos para aproximar. A câmara anima ao escolher uma pista.
 */
export const TerrainMap = forwardRef<MapHandle, Props>(function TerrainMap(
  { tracks, selected, onSelect, width, height, viewport },
  ref,
) {
  const base = width / 560;
  const contours = useMemo(() => getContours(), []);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const s = useSharedValue(1);
  const start = useSharedValue({ tx: 0, ty: 0, s: 1 });

  const clampScale = (v: number) => Math.min(3.2, Math.max(MIN_SCALE, v));

  const cameraTo = (cx: number, cy: number, scale: number, animated = true) => {
    const k = clampScale(scale);
    const focusY = viewport.top + (height - viewport.top - viewport.bottom) / 2;
    const nx = width / 2 - cx * base * k;
    const ny = focusY - cy * base * k;
    if (animated) {
      tx.value = withSpring(nx, spring.gentle);
      ty.value = withSpring(ny, spring.gentle);
      s.value = withSpring(k, spring.gentle);
    } else {
      tx.value = nx;
      ty.value = ny;
      s.value = k;
    }
  };

  // fill < 1 deixa margem para os nomes das pistas, que ficam ao lado do pino.
  const frame = (list: Track[], animated: boolean, fill = 0.6) => {
    const pts = list.flatMap((t) => t.points);
    if (!pts.length) return;
    const b = bbox(pts);
    const visH = height - viewport.top - viewport.bottom;
    const k = Math.min((width * fill) / (b.w * base), (visH * fill) / (b.h * base));
    cameraTo(b.cx, b.cy, k, animated);
  };

  useImperativeHandle(ref, () => ({
    focus: (track) => frame([track], true, 0.62),
    fitAll: (list) => frame(list, true),
    locate: () => cameraTo(ME.x, ME.y, 1.8),
  }));

  useEffect(() => {
    frame(tracks, false);
  }, [width, height]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onStart(() => {
      start.value = { tx: tx.value, ty: ty.value, s: s.value };
    })
    .onChange((e) => {
      tx.value += e.changeX;
      ty.value += e.changeY;
    })
    .onEnd((e) => {
      tx.value = withDecay({ velocity: e.velocityX, deceleration: 0.994 });
      ty.value = withDecay({ velocity: e.velocityY, deceleration: 0.994 });
    });

  const pinch = Gesture.Pinch()
    .onStart(() => {
      start.value = { tx: tx.value, ty: ty.value, s: s.value };
    })
    .onChange((e) => {
      const next = Math.min(3.2, Math.max(MIN_SCALE, start.value.s * e.scale));
      const r = next / start.value.s;
      tx.value = e.focalX - (e.focalX - start.value.tx) * r;
      ty.value = e.focalY - (e.focalY - start.value.ty) * r;
      s.value = next;
    });

  const gesture = Gesture.Simultaneous(pan, pinch);

  const camera = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: s.value }],
  }));
  /** Os pinos mantêm o tamanho quando o mapa aproxima. */
  const counter = useAnimatedStyle(() => ({ transform: [{ scale: 1 / s.value }] }));

  const selectedTrack = tracks.find((t) => t.id === selected) ?? null;

  return (
    <GestureDetector gesture={gesture}>
      <View style={[styles.wrap, { width, height }]} accessibilityLabel="Mapa de pistas de demonstração">
        <Animated.View style={[styles.canvas, { width: MAP_W * base, height: MAP_H * base }, camera]}>
          <Svg width={MAP_W * base} height={MAP_H * base} viewBox={`0 0 ${MAP_W} ${MAP_H}`}>
            <Path d={contours.minor} stroke={color.mapContour} strokeWidth={1} fill="none" />
            <Path d={contours.major} stroke={color.mapContourIndex} strokeWidth={1.4} fill="none" />
            <Path d={river} stroke={color.mapWater} strokeWidth={9} strokeLinecap="round" fill="none" />
            {roads.map((d) => (
              <Path key={d} d={d} stroke={color.mapRoad} strokeWidth={3} strokeDasharray="1 0" strokeLinecap="round" fill="none" />
            ))}
            {places.map((p) =>
              p.kind === "peak" ? (
                <G key={p.name}>
                  <Path d={`M${p.x - 8} ${p.y + 6} L${p.x} ${p.y - 7} L${p.x + 8} ${p.y + 6} Z`} fill={color.text2} />
                  <SvgText x={p.x + 14} y={p.y + 4} fill={color.text2} fontSize={17} fontWeight="700" fontFamily={FONT}>
                    {p.name}
                  </SvgText>
                  <SvgText x={p.x + 14} y={p.y + 23} fill={color.text3} fontSize={14} fontFamily={FONT}>
                    {p.sub}
                  </SvgText>
                </G>
              ) : (
                <G key={p.name}>
                  <Circle cx={p.x} cy={p.y} r={5} fill={color.text3} />
                  <SvgText x={p.x + 12} y={p.y + 6} fill={color.text3} fontSize={17} fontWeight="600" letterSpacing={2} fontFamily={FONT}>
                    {p.name.toUpperCase()}
                  </SvgText>
                </G>
              ),
            )}

            {tracks.map((t) => {
              const tint = difficulty[t.difficulty].color;
              const dim = selected !== null && selected !== t.id;
              const d = smoothPath(t.points);
              return (
                <G key={t.id} opacity={dim ? 0.32 : 1} onPress={() => onSelect(t.id)}>
                  <Path d={d} stroke="transparent" strokeWidth={34} fill="none" />
                  <Path d={d} stroke="#000" strokeOpacity={0.6} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <Path d={d} stroke={tint} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </G>
              );
            })}

            {selectedTrack && (
              <G key={`sel-${selectedTrack.id}`}>
                <Path
                  d={smoothPath(selectedTrack.points)}
                  stroke={difficulty[selectedTrack.difficulty].color}
                  strokeOpacity={0.22}
                  strokeWidth={22}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <DrawPath points={selectedTrack.points} tint={color.text} width={3} ms={1200} />
                {selectedTrack.sectors.slice(1).map((sec) => {
                  const [x, y] = selectedTrack.points[sec.from];
                  return <Circle key={sec.name} cx={x} cy={y} r={6} fill={color.bg} stroke={color.text} strokeWidth={2.5} />;
                })}
              </G>
            )}

            <Pulse />
            <Circle cx={ME.x} cy={ME.y} r={10} fill={color.accent} stroke={color.text} strokeWidth={3.5} />
          </Svg>

          {tracks.map((t) => {
            const [x, y] = t.points[0];
            const on = selected === t.id;
            // O nome vai para a esquerda se outra pista lhe tapar a direita
            // ou se esta for a partida mais à direita (o nome sairia do ecrã).
            const crowded = tracks.some((o) => o.id !== t.id && o.points[0][0] - x > 0 && o.points[0][0] - x < 260 && Math.abs(o.points[0][1] - y) < 45);
            const rightmost = x >= Math.max(...tracks.map((o) => o.points[0][0])) - 40;
            const left = crowded || (rightmost && tracks.length > 1);
            return (
              <Animated.View
                key={t.id}
                style={[
                  styles.pinBox,
                  left ? { right: MAP_W * base - x * base - 14, top: y * base - 14, transformOrigin: "100% 14px" } : { left: x * base - 14, top: y * base - 14 },
                  counter,
                ]}
              >
                <Tap
                  onPress={() => {
                    haptic.select();
                    onSelect(t.id);
                  }}
                  feedback="none"
                  scaleTo={0.88}
                  hitSlop={8}
                  accessibilityLabel={`${t.name}, ${difficulty[t.difficulty].label}`}
                  style={[styles.pinRow, left && { flexDirection: "row-reverse" }]}
                >
                  <View
                    style={[
                      styles.pin,
                      { borderColor: difficulty[t.difficulty].color },
                      on && { backgroundColor: difficulty[t.difficulty].color, transform: [{ scale: 1.15 }] },
                    ]}
                  />
                  <View style={[styles.label, on && styles.labelOn]}>
                    <Txt variant="caption" style={{ color: on ? color.bg : color.text }} numberOfLines={1}>
                      {t.name}
                    </Txt>
                  </View>
                </Tap>
              </Animated.View>
            );
          })}
        </Animated.View>
      </View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  wrap: { overflow: "hidden", backgroundColor: color.mapBg },
  canvas: { position: "absolute", left: 0, top: 0, transformOrigin: "0 0" },
  pinBox: { position: "absolute", transformOrigin: "14px 14px" },
  pinRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  pin: {
    width: 18,
    height: 18,
    margin: 5,
    borderRadius: 9,
    borderWidth: 4,
    backgroundColor: color.bg,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
  label: {
    paddingHorizontal: 8,
    height: 22,
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "rgba(10,13,15,0.85)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.hairlineStrong,
  },
  labelOn: { backgroundColor: color.text },
});
