import { Platform, type TextStyle } from "react-native";

/**
 * Tokens do Loumer. Todas as cores, tamanhos e raios saem daqui.
 * Grafite quase preto, texto claro e um único coral para ações e seleção.
 * Verde, âmbar e vermelho são reservados para estado (sucesso, aviso, erro).
 */
export const color = {
  bg: "#0A0D0F",
  bgRaised: "#101417",
  surface: "#161B1E",
  surface2: "#1D2327",
  surface3: "#273036",
  hairline: "rgba(255,255,255,0.07)",
  hairlineStrong: "rgba(255,255,255,0.13)",

  text: "#F3F5F6",
  text2: "#A3ACB3",
  text3: "#717A81",

  accent: "#FF7F5C",
  accentSoft: "rgba(255,127,92,0.15)",
  onAccent: "#1C0E09",

  success: "#45D483",
  successSoft: "rgba(69,212,131,0.15)",
  warning: "#FFC24D",
  warningSoft: "rgba(255,194,77,0.15)",
  danger: "#FF5F57",
  dangerSoft: "rgba(255,95,87,0.15)",

  glass: "rgba(20,25,28,0.72)",
  glassStrong: "rgba(16,20,23,0.9)",
  scrim: "rgba(0,0,0,0.6)",

  mapBg: "#0D1214",
  mapContour: "rgba(160,190,185,0.10)",
  mapContourIndex: "rgba(160,190,185,0.2)",
  mapWater: "#1B2E38",
  mapRoad: "rgba(220,225,228,0.16)",
} as const;

/**
 * Dificuldade das pistas em 5 níveis, como nos bike parks europeus:
 * verde < azul < vermelha < preta < pro. A ordem das chaves é a ordem dos filtros.
 * A "preta" é quase branca porque o fundo da app é escuro.
 */
export type Difficulty = "verde" | "azul" | "vermelha" | "preta" | "pro";

export const difficulty: Record<Difficulty, { label: string; short: string; color: string; rank: number }> = {
  verde: { label: "Fácil", short: "Verde", color: "#45D483", rank: 1 },
  azul: { label: "Intermédia", short: "Azul", color: "#5AA9FF", rank: 2 },
  vermelha: { label: "Difícil", short: "Vermelha", color: "#FF5F57", rank: 3 },
  preta: { label: "Muito difícil", short: "Preta", color: "#E6E9EB", rank: 4 },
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
  /** Brilho coral para a ação principal. */
  glow: { boxShadow: "0px 14px 34px -12px rgba(255,127,92,0.55)" },
} as const;

export const rim = {
  borderWidth: 1,
  borderColor: "rgba(255,255,255,0.05)",
  borderTopColor: "rgba(255,255,255,0.13)",
} as const;

/** Margem lateral dos ecrãs e espaço reservado para a pílula flutuante. */
export const layout = {
  gutter: 20,
  tabBarHeight: 64,
  tabBarBottom: 14,
  /** Espaço a deixar no fim de qualquer conteúdo com scroll. */
  bottomInset: 64 + 14 + 28,
};

const family = Platform.select({
  web: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  default: undefined,
});

const t = (
  fontSize: number,
  lineHeight: number,
  fontWeight: TextStyle["fontWeight"],
  letterSpacing = 0,
): TextStyle => ({ fontSize, lineHeight, fontWeight, letterSpacing, fontFamily: family });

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
