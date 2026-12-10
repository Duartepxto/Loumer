import Svg, { Circle, Path } from "react-native-svg";
import { color } from "../theme/tokens";

export type Sky = "sun" | "part" | "cloud" | "rain";

/** Ícones do tempo do design: sol, sol com nuvem, nuvem, chuva. */
export function WeatherIcon({ sky, size = 22 }: { sky: Sky; size?: number }) {
  const p = { fill: "none", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {sky === "sun" && (
        <>
          <Circle cx={12} cy={12} r={4.5} stroke={color.accent} {...p} />
          <Path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke={color.accent} {...p} />
        </>
      )}
      {sky === "part" && (
        <>
          <Circle cx={9} cy={9} r={3.5} stroke={color.accent} {...p} />
          <Path d="M8 19h9a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 8 19z" stroke={color.support} {...p} fill={color.bg} />
        </>
      )}
      {sky === "cloud" && <Path d="M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.3 3.3 0 0 0 7 18z" stroke={color.support} {...p} />}
      {sky === "rain" && (
        <>
          <Path d="M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.3 3.3 0 0 0 7 14z" stroke={color.support} {...p} />
          <Path d="M9 17l-1 3M13 17l-1 3M17 17l-1 3" stroke={color.gps} {...p} />
        </>
      )}
    </Svg>
  );
}
