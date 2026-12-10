/**
 * Cores dos setores: cada setor tem a sua cor, sempre a mesma (S1 azul-céu, S2 laranja…).
 * Não dizem se foste rápido ou lento: isso fica para as cores de tempo abaixo.
 * Verde e roxo ficam de fora porque são as cores dos tempos.
 */
export const sectorColors = ["#4FC3F7", "#FF8A3D", "#FF5C8A", "#7B8CFF", "#E9DDB8"];
export const sectorColor = (i: number) => sectorColors[i % sectorColors.length];

/**
 * Cores de tempo, como na Fórmula 1:
 * - roxo: o mais rápido de todos (ou, contra uma volta tua, o melhor das tuas voltas);
 * - verde: um melhor pessoal (o teu, ou o de quem comparas);
 * - vermelho: um tempo teu que não é o teu melhor (não melhoraste).
 */
export const timeColor = { best: "#B26BFF", pb: "#3DDC84", slow: "#FF5A5A" } as const;
