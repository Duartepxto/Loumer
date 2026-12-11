import { type TextStyle } from "react-native";

/**
 * Tokens do Loumer. Todas as cores, tamanhos e raios saem daqui.
 * Grafite quase preto, texto claro e um único coral para ações e seleção.
 * Verde, âmbar e vermelho são reservados para estado (sucesso, aviso, erro).
 */
export const color = {
  // Pinhal: fundo quase preto com um toque de verde.
  bg: "#0B0F0C",
  bgRaised: "#101511",
  surface: "#141A16",
  surface2: "#1C231E",
  surface3: "#222B25",
  hairline: "#1C231E",
  hairlineStrong: "rgba(238,240,232,0.14)",

  // Osso, apoio, líquen.
  text: "#EEF0E8",
  support: "#C8CFC6",
  text2: "#8C978E",
  text3: "#6B766E",

  // Baliza: o único destaque. Texto por cima dele é o fundo.
  accent: "#F2D13A",
  accentSoft: "rgba(242,209,58,0.14)",
  onAccent: "#0B0F0C",

  success: "#3DDC84",
  successSoft: "rgba(61,220,132,0.14)",
  warning: "#F2D13A",
  warningSoft: "rgba(242,209,58,0.14)",
  danger: "#FF5A5A",
  dangerSoft: "rgba(255,90,90,0.14)",
  gps: "#4EA8FF",
  mud: "#C77B3B",

  tabBar: "#161D18",
  tabPill: "#232D26",
  muted2: "#48544B",

  glass: "rgba(20,26,22,0.92)",
  glassStrong: "rgba(16,21,17,0.96)",
  scrim: "rgba(0,0,0,0.6)",

  mapBg: "#0E130F",
  mapContour: "rgba(160,190,165,0.10)",
  mapContourIndex: "rgba(160,190,165,0.2)",
  mapWater: "#1B2E38",
  mapRoad: "rgba(220,225,218,0.16)",
} as const;

/**
 * Dificuldade das pistas em 5 níveis, como nos bike parks europeus:
 * verde < azul < vermelha < preta < pro. A ordem das chaves é a ordem dos filtros.
 * A "preta" é quase branca porque o fundo da app é escuro.
 */
export type Difficulty = "verde" | "azul" | "vermelha" | "preta" | "pro";

export const difficulty: Record<Difficulty, { label: string; short: string; color: string; rank: number }> = {
  verde: { label: "Fácil", short: "Verde", color: "#3DDC84", rank: 1 },
  azul: { label: "Intermédia", short: "Azul", color: "#4EA8FF", rank: 2 },
  vermelha: { label: "Difícil", short: "Vermelha", color: "#FF5A5A", rank: 3 },
  preta: { label: "Muito difícil", short: "Preta", color: "#EEF0E8", rank: 4 },
  pro: { label: "Só profissionais", short: "Pro", color: "#B98CFF", rank: 5 },
};

export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 44,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  xxl: 32,
  pill: 999,
} as const;

/**
 * Profundidade. Três alturas de elevação e uma "luz de rebordo":
 * a luz vem de cima, por isso a aresta de cima de uma superfície é mais clara
 * e a sombra cai para baixo. Usa pouco: só o que flutua sobe.
 */
export const elevation = {
  low: { boxShadow: "0px 6px 16px -8px rgba(0,0,0,0.7)" },
  mid: { boxShadow: "0px 18px 36px -18px rgba(0,0,0,0.85), 0px 2px 6px 0px rgba(0,0,0,0.3)" },
  high: { boxShadow: "0px 30px 60px -24px rgba(0,0,0,0.9), 0px 4px 12px 0px rgba(0,0,0,0.35)" },
  /** Sem brilho colorido: a ação principal destaca-se pela cor, não pela sombra. */
  glow: {},
} as const;

export const rim = {
  borderWidth: 1,
  borderColor: "rgba(255,255,255,0.05)",
  borderTopColor: "rgba(255,255,255,0.13)",
} as const;

/** Margem lateral dos ecrãs e espaço reservado para a pílula flutuante. */
export const layout = {
  gutter: 16,
  tabBarHeight: 64,
  tabBarBottom: 30,
  /** Espaço a deixar no fim de qualquer conteúdo com scroll. */
  bottomInset: 64 + 30 + 24,
};

/**
 * Inter, carregada com expo-font. Cada peso é um ficheiro com nome próprio
 * (no Android o peso não se escolhe com fontWeight numa letra carregada).
 */
const interByWeight: Record<string, string> = {
  "400": "Inter_400Regular",
  "500": "Inter_500Medium",
  "600": "Inter_600SemiBold",
  "700": "Inter_700Bold",
  "800": "Inter_800ExtraBold",
  "900": "Inter_900Black",
};
const interItalic: Record<string, string> = {
  "700": "Inter_700Bold_Italic",
  "800": "Inter_800ExtraBold_Italic",
  "900": "Inter_900Black_Italic",
};

/** Nome da letra Inter certa para um peso e estilo. */
export function interFamily(weight: TextStyle["fontWeight"] = "400", italic = false): string {
  const w = weight === "bold" ? "700" : weight === "normal" ? "400" : String(weight);
  const key = Number(w) < 450 ? "400" : String(Math.round(Number(w) / 100) * 100);
  if (italic) return interItalic[key] ?? interItalic[Number(key) >= 800 ? "900" : "700"];
  return interByWeight[key] ?? "Inter_400Regular";
}

const t = (
  fontSize: number,
  lineHeight: number,
  fontWeight: TextStyle["fontWeight"],
  letterSpacing = 0,
): TextStyle => ({ fontSize, lineHeight, fontWeight, letterSpacing });

/** Escala tipográfica ao estilo das guias da Apple, com números grandes para dados. */
export const type = {
  display: t(92, 96, "800", -4),
  displaySm: t(56, 60, "800", -2),
  largeTitle: t(34, 40, "800", -0.9),
  title1: t(28, 34, "700", -0.6),
  title2: t(22, 28, "700", -0.4),
  title3: t(19, 24, "700", -0.25),
  headline: t(16, 21, "600", -0.15),
  body: t(16, 22, "400", -0.1),
  callout: t(15, 20, "500", -0.1),
  subhead: t(14, 19, "500", -0.05),
  footnote: t(13, 17, "500", 0),
  caption: t(12, 15, "600", 0.1),
  overline: t(11, 14, "700", 0.8),
} as const;

export type TypeVariant = keyof typeof type;
export type ColorName = keyof typeof color;
