import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import { color } from "../theme/tokens";

/** Desenho da Bisonte no estúdio (do design). */
export function BisonteArt({ width = 212 }: { width?: number }) {
  return (
    <Svg width={width} height={(width * 180) / 300} viewBox="0 0 300 180" accessibilityLabel="Bisonte no estúdio">
      <G strokeLinecap="round" strokeLinejoin="round">
        <G fill="none" stroke="#1A1E1B" strokeWidth={13}><Circle cx={66} cy={122} r={46} /><Circle cx={236} cy={122} r={46} /></G>
        <G fill="none" stroke="#2C322E" strokeWidth={13} strokeDasharray="3 4"><Circle cx={66} cy={122} r={46} /><Circle cx={236} cy={122} r={46} /></G>
        <G fill="none" stroke="#6B726D" strokeWidth={2}><Circle cx={66} cy={122} r={38} /><Circle cx={236} cy={122} r={38} /></G>
        <G stroke="#3A413C" strokeWidth={1}>
          <Path d="M66 84v76M28 122h76M39 95l54 54M93 95l-54 54" />
          <Path d="M236 84v76M198 122h76M209 95l54 54M263 95l-54 54" />
        </G>
        <G fill="none" stroke="#9AA19C" strokeWidth={3}><Circle cx={66} cy={122} r={13} /><Circle cx={236} cy={122} r={13} /></G>
        <Circle cx={66} cy={122} r={4} fill={color.text} />
        <Circle cx={236} cy={122} r={4} fill={color.text} />
        <Path d="M66 122 L118 112 L142 120" fill="none" stroke="#4A524C" strokeWidth={7} />
        <Path d="M66 122 L104 70" fill="none" stroke="#4A524C" strokeWidth={6} />
        <Path d="M142 120 L104 70 L118 52 L196 40 L206 54 L142 120 Z" fill="#D9DDD4" stroke={color.text} strokeWidth={2} />
        <Path d="M118 52 L142 120" fill="none" stroke="#B9BEB5" strokeWidth={5} />
        <Path d="M120 88 L150 72" fill="none" stroke={color.accent} strokeWidth={9} />
        <Path d="M123 86 l4 -6 M129 83 l4 -6 M135 80 l4 -6 M141 77 l4 -6" stroke={color.bg} strokeWidth={1.6} />
        <Path d="M104 70 L98 34" fill="none" stroke="#3A413C" strokeWidth={6} />
        <Path d="M84 30 h30" stroke="#1A1E1B" strokeWidth={8} />
        <Path d="M200 46 L236 122" fill="none" stroke="#1A1E1B" strokeWidth={9} />
        <Path d="M204 54 L222 92" fill="none" stroke="#C8A62A" strokeWidth={6} />
        <Path d="M190 22 L204 50 M184 18 h36" fill="none" stroke="#1A1E1B" strokeWidth={5} />
        <Path d="M196 26 L210 30" stroke="#2C322E" strokeWidth={10} />
        <Circle cx={142} cy={120} r={9} fill="#2C322E" stroke="#9AA19C" strokeWidth={2} />
        <Path d="M142 120 l14 12" stroke="#1A1E1B" strokeWidth={4} />
        <Path d="M150 134 h14" stroke="#1A1E1B" strokeWidth={5} />
        <Path d="M142 120 L236 122 M142 120 L66 122" fill="none" stroke="#6B726D" strokeWidth={1.4} strokeDasharray="2 2" />
        <SvgText x={152} y={66} fontSize={9} fontWeight="900" fontStyle="italic" fontFamily="Inter_900Black_Italic" fill={color.bg} transform="rotate(-9 152 66)">BISONTE</SvgText>
      </G>
    </Svg>
  );
}

/** Bike em traço simples, para uma bike sem foto. */
export function BikeOutline({ width = 210, tint = color.support }: { width?: number; tint?: string }) {
  return (
    <Svg width={width} height={(width * 116) / 210} viewBox="0 0 210 116" fill="none" stroke={tint} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={46} cy={80} r={31} stroke={color.muted2} strokeWidth={5} />
      <Circle cx={164} cy={80} r={31} stroke={color.muted2} strokeWidth={5} />
      <Path d="M46 80 94 82 128 36M94 82 84 30M46 80 84 30 128 36M128 36 164 80M78 26h18M122 24h18" />
    </Svg>
  );
}

const HEX = "M33 2 63 19v36L33 72 3 55V19z";

/** Medalha hexagonal das conquistas. Sem `fill` fica tracejada (por desbloquear). */
export function Medal({ fill, label, size = 66, pro, textSize = 20 }: { fill?: string; label?: string; size?: number; pro?: boolean; textSize?: number }) {
  return (
    <Svg width={size} height={(size * 74) / 66} viewBox="0 0 66 74">
      {fill ? <Path d={HEX} fill={fill} /> : <Path d={HEX} fill="none" stroke="#2B352E" strokeWidth={2} strokeDasharray="4 4" />}
      {pro ? (
        <Path d="M22 37l6-6 6 6-6 6zM32 37l6-6 6 6-6 6z" fill={color.bg} />
      ) : (
        label && (
          <SvgText x={33} y={fill ? 44 : 43} textAnchor="middle" fontSize={textSize} fontWeight={fill ? "900" : "800"} fontStyle={fill ? "italic" : "normal"} fontFamily={fill ? "Inter_900Black_Italic" : "Inter_800ExtraBold"} fill={fill ? color.bg : color.muted2}>
            {label}
          </SvgText>
        )
      )}
    </Svg>
  );
}
