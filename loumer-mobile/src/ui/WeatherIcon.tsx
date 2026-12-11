import Svg, { Circle, Path } from "react-native-svg";
import { color } from "../theme/tokens";

export type Sky = "sun" | "part" | "cloud" | "rain";

const MOON = "M19 14.6A7.5 7.5 0 0 1 9.4 5 7.5 7.5 0 1 0 19 14.6z";

/** Ícones do tempo do design: sol, sol com nuvem, nuvem, chuva. De noite, a lua em vez do sol. */
export function WeatherIcon({ sky, size = 22, night = false }: { sky: Sky; size?: number; night?: boolean }) {
  const p = { fill: "none", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {night && sky === "sun" && <Path d={MOON} stroke="#C9D4E6" {...p} />}
      {night && sky === "part" && (
        <>
          <Path d="M13 9.2A4.6 4.6 0 0 1 7.2 3.4 4.6 4.6 0 1 0 13 9.2z" stroke="#C9D4E6" {...p} />
          <Path d="M8 19h9a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 8 19z" stroke={color.support} {...p} fill={color.bg} />
        </>
      )}
      {!night && sky === "sun" && (
        <>
          <Circle cx={12} cy={12} r={4.5} stroke={color.accent} {...p} />
          <Path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke={color.accent} {...p} />
        </>
      )}
      {!night && sky === "part" && (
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
