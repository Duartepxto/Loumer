import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

/**
 * Lou, o javali das serras do Minho, com óculos de downhill.
 * É a cara do assistente e aparece nos recordes. Nunca no meio de dados nem em botões de ação.
 */
export function Lou({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Path d="M30 40 L22 14 Q24 11 27 13 L48 30 Z" fill="#2A332E" />
      <Path d="M90 40 L98 14 Q96 11 93 13 L72 30 Z" fill="#2A332E" />
      <Path d="M29 36 L25 21 L40 31 Z" fill="#C98A78" />
      <Path d="M91 36 L95 21 L80 31 Z" fill="#C98A78" />
      <Path d="M60 24 C84 24 98 40 98 62 C98 86 82 104 60 104 C38 104 22 86 22 62 C22 40 36 24 60 24 Z" fill="#3A4540" />
      <Path d="M50 26 L54 15 L58 25 L62 13 L66 25 L71 17 L72 28 Z" fill="#2A332E" />
      <Path d="M22 50 C40 44 80 44 98 50 L98 58 C80 52 40 52 22 58 Z" fill="#F2D13A" />
      <Rect x={34} y={36} width={52} height={20} rx={10} fill="#0B0F0C" stroke="#F2D13A" strokeWidth={3.5} />
      <Path d="M42 42 L52 42" stroke="#EEF0E8" strokeWidth={2.4} strokeLinecap="round" opacity={0.7} />
      <Ellipse cx={45} cy={68} rx={5.2} ry={5.8} fill="#EEF0E8" />
      <Ellipse cx={75} cy={68} rx={5.2} ry={5.8} fill="#EEF0E8" />
      <Circle cx={46.4} cy={69} r={2.9} fill="#0B0F0C" />
      <Circle cx={76.4} cy={69} r={2.9} fill="#0B0F0C" />
      <Ellipse cx={60} cy={88} rx={19} ry={13} fill="#C98A78" />
      <Ellipse cx={53.5} cy={88} rx={3} ry={4.2} fill="#5A3A31" />
      <Ellipse cx={66.5} cy={88} rx={3} ry={4.2} fill="#5A3A31" />
      <Path d="M42 94 Q37 88 39 80 Q42 87 46 90 Z" fill="#EEF0E8" />
      <Path d="M78 94 Q83 88 81 80 Q78 87 74 90 Z" fill="#EEF0E8" />
    </Svg>
  );
}
