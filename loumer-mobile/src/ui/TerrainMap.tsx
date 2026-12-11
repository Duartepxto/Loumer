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
import { MAP_H, MAP_W, ME, places } from "../data/terrain";
import { MapAttribution, MapTiles } from "./MapTiles";
import { spring } from "../theme/motion";
import { color, difficulty } from "../theme/tokens";
import { DrawPath } from "./Trace";
import { Txt } from "./Txt";

const ACircle = Animated.createAnimatedComponent(Circle);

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
  /** A tua posição na folha (real ou de demonstração). */
  me?: { x: number; y: number };
};

function Pulse({ me }: { me: { x: number; y: number } }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 2000 }), -1, false);
  }, [p]);
  const props = useAnimatedProps(() => ({ r: 12 + p.value * 30, opacity: 0.55 * (1 - p.value) }));
  return <ACircle cx={me.x} cy={me.y} fill={color.gps} animatedProps={props} />;
}

/**
 * Mapa topográfico de demonstração: relevo, rio, estradas e pistas.
 * Arrasta para mover, junta os dedos para aproximar. A câmara anima ao escolher uma pista.
 */
export const TerrainMap = forwardRef<MapHandle, Props>(function TerrainMap(
  { tracks, selected, onSelect, width, height, viewport, me = ME },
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
    focus: (track, bottom) => frame([track], true, 0.62, bottom),
    fitAll: (list) => frame(list, true),
    locate: () => cameraTo(me.x, me.y, 1.8),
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
              const d = smoothPath(t.points);
              if (t.id === selected) return null;
              return (
                <G key={t.id} onPress={() => onSelect(t.id)}>
                  <Path d={d} stroke="transparent" strokeWidth={34} fill="none" />
                  <Path d={d} stroke={color.bg} strokeOpacity={0.7} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <Path d={d} stroke={tint} strokeOpacity={0.75} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </G>
              );
            })}

            {/* Pista escolhida: mais grossa, a branco, desenhada da partida à meta. */}
            {selectedTrack && (
              <G key={`sel-${selectedTrack.id}`} onPress={() => onSelect(selectedTrack.id)}>
                <DrawPath points={selectedTrack.points} tint={color.bg} width={15} ms={1400} />
                <DrawPath points={selectedTrack.points} tint={color.text} width={8} ms={1400} />
                <Circle cx={selectedTrack.points[0][0]} cy={selectedTrack.points[0][1]} r={11} fill={color.bg} stroke={color.text} strokeWidth={4} />
                <Circle
                  cx={selectedTrack.points[selectedTrack.points.length - 1][0]}
                  cy={selectedTrack.points[selectedTrack.points.length - 1][1]}
                  r={11}
                  fill={color.text}
                  stroke={color.bg}
                  strokeWidth={4}
                />
              </G>
            )}

            <Pulse me={me} />
            <Circle cx={me.x} cy={me.y} r={9} fill={color.gps} stroke={color.text} strokeWidth={3.5} />
          </Svg>

          {/* Nomes das zonas, em maiúsculas espaçadas, com a altitude do topo. */}
          {places.map((p) => (
            <Animated.View key={p.name} pointerEvents="none" style={[styles.place, { left: p.x * base - 60, top: p.y * base - 26 }, counter]}>
              <Txt style={styles.placeName}>{p.name.toUpperCase()}</Txt>
              {!!p.sub && <Txt tabular style={styles.placeSub}>{p.sub}</Txt>}
            </Animated.View>
          ))}
        </Animated.View>
        <MapAttribution style={{ position: "absolute", left: 8, bottom: viewport.bottom + 6 }} />
      </View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  wrap: { overflow: "hidden", backgroundColor: color.mapBg },
  canvas: { position: "absolute", left: 0, top: 0, transformOrigin: "0 0" },
  place: { position: "absolute", width: 120, alignItems: "center", transformOrigin: "60px 26px" },
  placeName: { fontSize: 11, lineHeight: 14, fontWeight: "700", letterSpacing: 1.4, color: color.support, textShadowColor: color.bg, textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
  placeSub: { fontSize: 10, lineHeight: 13, color: color.text2, textShadowColor: color.bg, textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
});
