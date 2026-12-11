import { useSyncExternalStore } from "react";
import { kvGet, kvSet } from "./kv";

/*
 * Estilo do mapa, igual em todos os mapas da app e guardado no telemóvel:
 *  - "ruas": mapa cinzento-escuro com estradas e nomes (o de sempre);
 *  - "satelite": fotografia aérea com os nomes e as estradas por cima.
 * Os dois vêm dos servidores públicos da Esri, sem chave nem custo.
 */
export type MapStyle = "ruas" | "satelite";

let style: MapStyle = kvGet<MapStyle>("mapStyle", "ruas");
const subs = new Set<() => void>();

export const getMapStyle = () => style;

export function setMapStyle(s: MapStyle) {
  style = s;
  kvSet("mapStyle", s);
  subs.forEach((f) => f());
}

export const toggleMapStyle = () => setMapStyle(style === "ruas" ? "satelite" : "ruas");

export function useMapStyle(): MapStyle {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => style,
  );
}
