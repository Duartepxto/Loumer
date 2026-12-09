import Svg, { Circle, Path, Rect } from "react-native-svg";
import { color } from "../theme/tokens";

/**
 * Família única de ícones: grelha de 24, traço de 1,8 e pontas redondas.
 * Desenhados para o Loumer, sem bibliotecas externas.
 */
const paths = {
  home: "M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8.5Z",
  explore: "M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Zm0 0v14m6-12v14",
  activity: "M3 12h3.5l2.5-6 4 12 2.5-6H21",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8c.6-3.6 3.7-6 7.5-6s6.9 2.4 7.5 6",
  search: "m20 20-4.2-4.2M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z",
  sliders: "M4 7h9m4 0h3M4 17h3m4 0h9M15 4.5v5M9 14.5v5",
  list: "M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01",
  map: "M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z",
  chevronRight: "m9.5 5.5 6.5 6.5-6.5 6.5",
  chevronLeft: "M14.5 5.5 8 12l6.5 6.5",
  chevronDown: "m5.5 9.5 6.5 6.5 6.5-6.5",
  close: "M6 6l12 12M18 6 6 18",
  check: "m5 12.5 4.5 4.5L19 7.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  pause: "M8.5 5.5v13M15.5 5.5v13",
  play: "M7.5 5.2v13.6a.6.6 0 0 0 .9.5l10.6-6.8a.6.6 0 0 0 0-1L8.4 4.7a.6.6 0 0 0-.9.5Z",
  stop: "M6.5 6.5h11v11h-11z",
  alert: "M12 8.5v4.5m0 3.2h.01M10.3 4.2 2.9 17.2A2 2 0 0 0 4.6 20h14.8a2 2 0 0 0 1.7-2.8L13.7 4.2a2 2 0 0 0-3.4 0Z",
  info: "M12 11v5.5m0-9h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  clock: "M12 7.5V12l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  distance: "M5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm14-10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6.5 15.5 17.5 8.5",
  descent: "M3 5h4l4 6 3-2 7 10H3V5Z",
  mountain: "m3 19 6.5-11 3.5 6 2.5-3.5L21 19H3Z",
  speed: "M12 14 16 9M4.5 18a9 9 0 1 1 15 0",
  bolt: "M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z",
  gps: "M12 2.5v3m0 13v3M2.5 12h3m13 0h3M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0-3.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  locate: "M20.5 3.5 3.5 10.6l7 2.9 2.9 7 7.1-17Z",
  layers: "m12 4 9 5-9 5-9-5 9-5Zm-9 9.5 9 5 9-5",
  share: "M12 15V3.5m0 0L8 7.5m4-4 4 4M5.5 12v6.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V12",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.5 7.5 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7.4 7.4 0 0 0-2-1.2L14.6 3h-4l-.4 2.6a7.4 7.4 0 0 0-2 1.2L5.9 5.9l-2 3.4 2 1.5a7.6 7.6 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-.9a7.4 7.4 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2Z",
  bike: "M5.5 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm13 0a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5.5 14.5 9 8h6l3.5 6.5M12 14.5 9 8m6 0-1.5-3H16",
  wrench: "M14.7 6.3a4 4 0 0 0-5.4 5.1L4 16.7 7.3 20l5.3-5.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0V4Zm0 2H4.5v1A3.5 3.5 0 0 0 8 10.5M16 6h3.5v1a3.5 3.5 0 0 1-3.5 3.5M12 13v4m-3.5 3h7l-1-3h-5l-1 3Z",
  flag: "M5 21V4m0 0h11l-2 4 2 4H5",
  camera: "M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9ZM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  sparkle: "M12 3.5 13.6 9 19 10.5 13.6 12 12 17.5 10.4 12 5 10.5 10.4 9 12 3.5ZM18.5 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z",
  tree: "M12 21v-5m0 0H5.5L9 11H7l5-7 5 7h-2l3.5 5H12Z",
  rock: "M3.5 18.5 6 11l4-4 5 1.5 3.5 4 2 6H3.5Z",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c.5-3.2 2.9-5 6-5s5.5 1.8 6 5m1.5-9a3 3 0 1 0 0-6m2.5 15c-.3-2.2-1.4-3.8-3-4.6",
  bell: "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Zm4 4h4",
  dots: "M5.5 12h.01M12 12h.01M18.5 12h.01",
} as const;

export type IconName = keyof typeof paths | "record";

type Props = {
  name: IconName;
  size?: number;
  tint?: string;
  strokeWidth?: number;
  filled?: boolean;
};

export function Icon({ name, size = 22, tint = color.text, strokeWidth = 1.8, filled }: Props) {
  if (name === "record") {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
        <Circle cx={12} cy={12} r={8.2} stroke={tint} strokeWidth={strokeWidth} fill="none" />
        <Circle cx={12} cy={12} r={4.4} fill={tint} />
      </Svg>
    );
  }
  if (name === "stop") {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
        <Rect x={6.5} y={6.5} width={11} height={11} rx={2.5} fill={tint} />
      </Svg>
    );
  }
  const solid = filled || name === "play";
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path
        d={paths[name]}
        stroke={tint}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={solid ? tint : "none"}
      />
    </Svg>
  );
}
