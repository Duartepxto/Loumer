import { Linking } from "react-native";
import { toLatLon } from "../data/terrain";

/** Coordenadas de um ponto da folha do mapa, para mostrar ("41,5390° N, 8,3684° W"). */
export function coords(x: number, y: number) {
  const { lat, lon } = toLatLon(x, y);
  const f = (v: number) => Math.abs(v).toFixed(4).replace(".", ",");
  return `${f(lat)}° ${lat >= 0 ? "N" : "S"}, ${f(lon)}° ${lon >= 0 ? "E" : "W"}`;
}

/** Abre a app de mapas do telemóvel com o caminho até um ponto da folha do mapa. */
export function openDirections(x: number, y: number) {
  const { lat, lon } = toLatLon(x, y);
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(5)},${lon.toFixed(5)}`);
}
