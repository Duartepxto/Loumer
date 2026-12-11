import { memo, useMemo } from "react";
import { Image, PixelRatio, Platform, StyleSheet, View } from "react-native";
import { TILE_Z, mapLayers, tilesFor } from "../data/terrain";
import { useMapStyle } from "../state/mapStyle";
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
  const layer = mapLayers[useMapStyle()];
  // Mais detalhe quando o mapa está ampliado (mapas pequenos das páginas), até um máximo
  // de imagens por mapa, para não pesar. O mapa grande do Explorar fica no zoom base.
  const tiles = useMemo(() => {
    const want = Math.floor(Math.log2(Math.max(1, scale * PixelRatio.get())));
    let dz = Math.max(0, Math.min(want, layer.maxZ - TILE_Z));
    let list = tilesFor(x, y, w, h, dz);
    while (dz > 0 && list.length > 40) list = tilesFor(x, y, w, h, --dz);
    return list;
  }, [x, y, w, h, scale, layer.maxZ]);
  // Meio píxel a mais esconde as frestas entre tiles quando o mapa é escalado.
  const at = (t: { x: number; y: number; size: number }) => ({ position: "absolute" as const, left: (t.x - x) * scale, top: (t.y - y) * scale, width: t.size * scale + 0.5, height: t.size * scale + 0.5 });
  return (
    <View style={[StyleSheet.absoluteFill, styles.wrap]} pointerEvents="none">
      {tiles.map((t) => (
        <Image key={`b${t.key}`} source={{ uri: layer.base(t.tx, t.ty, t.z), headers }} style={at(t)} fadeDuration={150} />
      ))}
      {layer.veil && <View style={[StyleSheet.absoluteFill, { backgroundColor: color.bg, opacity: veil }]} />}
      {/* Estradas e nomes por cima, para se lerem bem. */}
      {layer.over.map((url, k) =>
        tiles.map((t) => <Image key={`o${k}${t.key}`} source={{ uri: url(t.tx, t.ty, t.z), headers }} style={at(t)} fadeDuration={150} />),
      )}
    </View>
  );
});

/** Atribuição obrigatória dos dados do mapa. */
export function MapAttribution({ style }: { style?: object }) {
  const layer = mapLayers[useMapStyle()];
  return (
    <View style={[styles.attr, style]} pointerEvents="none">
      <Txt variant="caption" tone="text3" style={styles.attrText} numberOfLines={1}>
        {layer.attribution}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: "hidden", backgroundColor: color.mapBg },
  attr: { paddingHorizontal: 6, paddingVertical: 2 },
  attrText: { fontSize: 9, lineHeight: 12, letterSpacing: 0 },
});
