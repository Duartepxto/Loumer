import { useEffect, useMemo } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedProps, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, G, Path } from "react-native-svg";
import { bbox, pathLength, smoothPath, type Pt } from "../data/geo";
import { duration, ease } from "../theme/motion";
import { color } from "../theme/tokens";
import { MapAttribution, MapTiles } from "./MapTiles";

const APath = Animated.createAnimatedComponent(Path);

/** Caminho que se desenha do início ao fim. */
export function DrawPath({
  points,
  tint,
  width,
  delay = 0,
  ms = duration.draw,
  animate = true,
  opacity = 1,
}: {
  points: Pt[];
  tint: string;
  width: number;
  delay?: number;
  ms?: number;
  animate?: boolean;
  opacity?: number;
}) {
  const d = useMemo(() => smoothPath(points), [points]);
  const len = useMemo(() => pathLength(points), [points]);
  const p = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (!animate) {
      p.value = 1;
      return;
    }
    p.value = 0;
    p.value = withDelay(delay, withTiming(1, { duration: ms, easing: ease.inOut }));
  }, [animate, d, delay, ms, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }));
  return (
    <APath
      d={d}
      stroke={tint}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      opacity={opacity}
      strokeDasharray={`${len} ${len}`}
      animatedProps={props}
    />
  );
}

/** Região do mapa à volta de uns pontos, com a proporção pedida. */
export function regionFor(points: Pt[], aspect: number, pad = 0.28) {
  const b = bbox(points);
  let w = b.w * (1 + pad * 2);
  let h = b.h * (1 + pad * 2);
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  w = Math.max(w, 160);
  h = w / aspect;
  return { x: b.cx - w / 2, y: b.cy - h / 2, w, h };
}

/**
 * Mapa pequeno (tiles reais) com o traçado, para cartões e cabeçalhos.
 * O traçado desenha-se ao aparecer.
 */
export function TrackTile({
  points,
  width,
  height,
  tint = color.accent,
  animate = true,
  delay = 0,
  highlight,
  radius = 0,
  style,
  pins = true,
  sectorMarks,
  attribution,
}: {
  points: Pt[];
  width: number;
  height: number;
  tint?: string;
  animate?: boolean;
  delay?: number;
  /** Índices [de, até] de um troço a destacar. */
  highlight?: [number, number] | null;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  pins?: boolean;
  sectorMarks?: number[];
  /** Mostra a atribuição do mapa a esta distância do fundo (para mapas grandes). */
  attribution?: number;
}) {
  const region = useMemo(() => regionFor(points, width / height), [points, width, height]);
  const k = region.w / width;
  const start = points[0];
  const end = points[points.length - 1];
  return (
    <View style={[{ width, height, borderRadius: radius, overflow: "hidden", backgroundColor: color.mapBg }, style]}>
      <MapTiles x={region.x} y={region.y} w={region.w} h={region.h} scale={width / region.w} />
      {/* Posição absoluta: fica por cima dos tiles (também absolutos) em todas as plataformas. */}
      <Svg width={width} height={height} viewBox={`${region.x} ${region.y} ${region.w} ${region.h}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <Path d={smoothPath(points)} stroke="#000" strokeOpacity={0.55} strokeWidth={7 * k} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <DrawPath points={points} tint={highlight ? tint + "55" : tint} width={3.6 * k} animate={animate} delay={delay} />
        {highlight && (
          <DrawPath points={points.slice(highlight[0], highlight[1] + 1)} tint={tint} width={4.6 * k} animate={animate} delay={delay + 200} ms={600} />
        )}
        {sectorMarks?.map((i) => (
          <Circle key={i} cx={points[i][0]} cy={points[i][1]} r={3.6 * k} fill={color.bg} stroke={color.text} strokeWidth={1.6 * k} />
        ))}
        {pins && (
          <G>
            <Circle cx={start[0]} cy={start[1]} r={5.5 * k} fill={color.success} stroke={color.bg} strokeWidth={2 * k} />
            <Circle cx={end[0]} cy={end[1]} r={5.5 * k} fill={color.text} stroke={color.bg} strokeWidth={2 * k} />
            <Circle cx={end[0]} cy={end[1]} r={2 * k} fill={color.bg} />
          </G>
        )}
      </Svg>
      {attribution !== undefined && <MapAttribution style={{ position: "absolute", right: 8, bottom: attribution }} />}
    </View>
  );
}
