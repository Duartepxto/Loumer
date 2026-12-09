import { forwardRef, useEffect, useImperativeHandle } from "react";
import { StyleSheet, View } from "react-native";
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
import Svg, { Circle, G, Path } from "react-native-svg";
import { bbox, smoothPath } from "../data/geo";
import type { Track } from "../data/demo";
import { MAP_H, MAP_W } from "../data/terrain";
import { MapAttribution, MapTiles } from "./MapTiles";
import { spring } from "../theme/motion";
import { haptic } from "../theme/haptics";
import { color, difficulty } from "../theme/tokens";
import { Tap } from "./Tap";
import { DrawPath } from "./Trace";
import { Txt } from "./Txt";

const ACircle = Animated.createAnimatedComponent(Circle);
/** Posição do rider no mapa de demonstração. */
const ME = { x: 612, y: 528 };

/** Zoom mínimo: o suficiente para ver as cinco pistas e os nomes num telemóvel de 375 px. */
const MIN_SCALE = 0.55;
const MIN_SCALE_AUTO = 0.3;
/** Margem de mapa à volta da folha, em unidades. Cobre o ecrã inteiro no zoom mínimo. */
const PAD = { x: 512, y: 640 };

export type MapHandle = {
  /** `bottom`: altura da folha que vai ficar aberta (a câmara enquadra a pista acima dela). */
  focus: (track: Track, bottom?: number) => void;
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
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const s = useSharedValue(1);
  const start = useSharedValue({ tx: 0, ty: 0, s: 1 });

  // A câmara automática pode afastar-se mais do que o dedo: com a folha aberta sobra pouco mapa visível.
  const clampScale = (v: number) => Math.min(3.2, Math.max(MIN_SCALE_AUTO, v));

  const cameraTo = (cx: number, cy: number, scale: number, animated = true, bottom = viewport.bottom) => {
    const k = clampScale(scale);
    const focusY = viewport.top + (height - viewport.top - bottom) / 2;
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
  const frame = (list: Track[], animated: boolean, fill = 0.6, bottom = viewport.bottom) => {
    const pts = list.flatMap((t) => t.points);
    if (!pts.length) return;
    const b = bbox(pts);
    const visH = height - viewport.top - bottom;
    const k = Math.min((width * fill) / (b.w * base), (visH * fill) / (b.h * base));
    cameraTo(b.cx, b.cy, k, animated, bottom);
  };

  useImperativeHandle(ref, () => ({
    focus: (track, bottom) => frame([track], true, 0.7, bottom),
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
      <View style={[styles.wrap, { width, height }]} accessibilityLabel="Mapa dos montes de Braga com pistas de demonstração">
        <Animated.View style={[styles.canvas, { width: MAP_W * base, height: MAP_H * base }, camera]}>
          {/* Os tiles vão além da folha, para não haver faixas vazias com o mapa afastado. */}
          <View style={{ position: "absolute", left: -PAD.x * base, top: -PAD.y * base, width: (MAP_W + PAD.x * 2) * base, height: (MAP_H + PAD.y * 2) * base }}>
            <MapTiles x={-PAD.x} y={-PAD.y} w={MAP_W + PAD.x * 2} h={MAP_H + PAD.y * 2} scale={base} />
          </View>
          <Svg width={MAP_W * base} height={MAP_H * base} viewBox={`0 0 ${MAP_W} ${MAP_H}`} style={{ position: "absolute", left: 0, top: 0 }}>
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
        <MapAttribution style={{ position: "absolute", left: 8, bottom: viewport.bottom + 6 }} />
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
