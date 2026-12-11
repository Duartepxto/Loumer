import { memo, useMemo } from "react";
import { Image, Platform, StyleSheet, View } from "react-native";
import { ATTRIBUTION, TILE, tilesFor } from "../data/terrain";
import { color } from "../theme/tokens";
import { Txt } from "./Txt";

/** Os servidores de tiles pedem que cada app se identifique. A web envia o endereço da página. */
const headers = Platform.OS === "web" ? undefined : { "User-Agent": "Loumer-prototipo/0.1" };

/**
 * Mapa real em tiles: imagens de 256 × 256 postas em grelha.
 * A região está em unidades da folha do mapa e `scale` diz quantos píxeis tem cada unidade.
 * Por cima vai um véu leve, para o mapa combinar com a app
 * e os traçados coloridos sobressaírem. Se um tile não carregar, vê-se o fundo do mapa.
 */
export const MapTiles = memo(function MapTiles({
  x,
  y,
  w,
  h,
  scale,
  veil = 0.12,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
  veil?: number;
}) {
  const tiles = useMemo(() => tilesFor(x, y, w, h), [x, y, w, h]);
  const size = TILE * scale;
  return (
    <View style={[StyleSheet.absoluteFill, styles.wrap]} pointerEvents="none">
      {tiles.map((t) => (
        <Image
          key={t.key}
          source={{ uri: t.url, headers }}
          // Meio píxel a mais esconde as frestas entre tiles quando o mapa é escalado.
          style={{ position: "absolute", left: (t.x - x) * scale, top: (t.y - y) * scale, width: size + 0.5, height: size + 0.5 }}
          fadeDuration={150}
        />
      ))}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color.bg, opacity: veil }]} />
      {/* Nomes das ruas e dos lugares por cima do véu, para se lerem bem. */}
      {tiles.map((t) => (
        <Image
          key={`l${t.key}`}
          source={{ uri: t.label, headers }}
          style={{ position: "absolute", left: (t.x - x) * scale, top: (t.y - y) * scale, width: size + 0.5, height: size + 0.5 }}
          fadeDuration={150}
        />
      ))}
    </View>
  );
});

/** Atribuição obrigatória dos dados do mapa. */
export function MapAttribution({ style }: { style?: object }) {
  return (
    <View style={[styles.attr, style]} pointerEvents="none">
      <Txt variant="caption" tone="text3" style={styles.attrText} numberOfLines={1}>
        {ATTRIBUTION}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: "hidden", backgroundColor: color.mapBg },
  attr: { paddingHorizontal: 6, paddingVertical: 2 },
  attrText: { fontSize: 9, lineHeight: 12, letterSpacing: 0 },
});
