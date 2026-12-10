import { Easing, FadeInDown, ReduceMotion } from "react-native-reanimated";

/**
 * Tabela única de movimento. Cada animação da app usa uma destas molas ou durações,
 * para que tudo se mova com o mesmo carácter. Todas respeitam a opção
 * "reduzir movimento" do sistema.
 */
export const spring = {
  /** Toques, interruptores e seleção: rápido e firme. */
  snappy: { damping: 22, stiffness: 340, mass: 0.7, reduceMotion: ReduceMotion.System },
  /** Painéis, folhas e navegação. */
  smooth: { damping: 28, stiffness: 240, mass: 1, reduceMotion: ReduceMotion.System },
  /** Movimentos grandes, como a câmara do mapa. */
  gentle: { damping: 24, stiffness: 120, mass: 1, reduceMotion: ReduceMotion.System },
  /** Confirmações de sucesso: um pequeno salto. */
  pop: { damping: 12, stiffness: 260, mass: 0.8, reduceMotion: ReduceMotion.System },
} as const;

export const duration = {
  fast: 160,
  base: 240,
  slow: 380,
  draw: 1100,
} as const;

export const ease = {
  standard: Easing.bezier(0.2, 0, 0, 1),
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
} as const;

/** Intervalo entre elementos que entram em cascata. */
export const stagger = 50;

export const timing = (ms: number = duration.base) => ({
  duration: ms,
  easing: ease.out,
  reduceMotion: ReduceMotion.System,
});

/** Curva única do design: começa decidida e pousa sem passar do sítio. */
export const designEase = Easing.bezier(0.2, 0, 0, 1);

/** Entrada em cascata do design: sobe e aparece em 600 ms, mais 60 ms por linha. */
export const rise = (i: number, base = 0) =>
  FadeInDown.duration(600)
    .delay(base + i * 60)
    .easing(designEase)
    .reduceMotion(ReduceMotion.System);
