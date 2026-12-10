import Svg, { Circle, Path, Rect } from "react-native-svg";
import { difficulty, type Difficulty } from "../theme/tokens";

/**
 * Dificuldade com cor e forma, nunca só cor: verde círculo, azul quadrado,
 * vermelha triângulo, preta losango, pro dois losangos.
 */
export function DifficultyMark({ level, size = 12 }: { level: Difficulty; size?: number }) {
  const fill = difficulty[level].color;
  const label = difficulty[level].short;
  if (level === "pro") {
    return (
      <Svg width={size * 1.9} height={size} viewBox="0 0 23 12" accessibilityLabel={label}>
        <Path d="M6 0.5 11.5 6 6 11.5 0.5 6z" fill={fill} />
        <Path d="M17 0.5 22.5 6 17 11.5 11.5 6z" fill={fill} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" accessibilityLabel={label}>
      {level === "verde" && <Circle cx={6} cy={6} r={5.5} fill={fill} />}
      {level === "azul" && <Rect x={1} y={1} width={10} height={10} fill={fill} />}
      {level === "vermelha" && <Path d="M6 0.8 11.5 11 0.5 11z" fill={fill} />}
      {level === "preta" && <Path d="M6 0.5 11.5 6 6 11.5 0.5 6z" fill={fill} />}
    </Svg>
  );
}
