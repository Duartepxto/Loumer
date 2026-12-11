import { fromLatLon } from "../data/terrain";
import type { Pt } from "../data/geo";
import type { Point } from "../../recording";

/** Distância em metros entre dois pontos de GPS (fórmula de haversine). */
function meters(a: Point, b: Point) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Pontos com precisão pior do que isto não contam para distância nem velocidade. */
const MAX_ACCURACY_M = 25;

/**
 * Calcula os números da gravação a partir dos pontos guardados.
 * Ignora pontos imprecisos e saltos impossíveis (mais de 120 km/h entre dois pontos).
 * O desnível soma só as descidas maiores do que 2 m, para o ruído da altitude não inflacionar.
 */
export function measure(points: Point[]) {
  const good = points.filter((p) => p.accuracy === null || p.accuracy <= MAX_ACCURACY_M);
  let distanceM = 0;
  let maxSpeed = 0;
  let dropM = 0;
  let ref: number | null = null;
  for (let i = 1; i < good.length; i++) {
    const d = meters(good[i - 1], good[i]);
    const dt = (good[i].timestamp - good[i - 1].timestamp) / 1000;
    const kmh = dt > 0 ? (d / dt) * 3.6 : 0;
    if (kmh > 120) continue;
    distanceM += d;
    const sp = good[i].speed !== null && good[i].speed! >= 0 ? good[i].speed! * 3.6 : kmh;
    maxSpeed = Math.max(maxSpeed, Math.min(sp, 120));
  }
  for (const p of good) {
    if (p.altitude === null) continue;
    if (ref === null) ref = p.altitude;
    else if (ref - p.altitude > 2) {
      dropM += ref - p.altitude;
      ref = p.altitude;
    } else if (p.altitude > ref) ref = p.altitude;
  }
  const last = points[points.length - 1];
  const firstAlt = good.find((p) => p.altitude !== null)?.altitude ?? 0;
  const lastSpeed = last?.speed !== null && last?.speed !== undefined && last.speed >= 0 ? last.speed * 3.6 : 0;
  return {
    distanceM,
    speed: lastSpeed,
    maxSpeed,
    startAlt: firstAlt,
    altitude: last?.altitude ?? firstAlt,
    dropM,
    accuracy: last?.accuracy ?? null,
    trail: good.map((p) => {
      const q = fromLatLon(p.latitude, p.longitude);
      return [q.x, q.y] as Pt;
    }),
  };
}

