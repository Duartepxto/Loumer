import type { Point } from "./recording";

export type Track = { rideId: number; name: string; markers: number[] };
export const MAX_GPS_GAP_MS = 15_000;

export function validateTrack(track: Track, points: Point[]) {
  const timestamps = new Set(points.map((point) => point.timestamp));
  if (!track.name.trim() || track.name.trim().length > 64)
    throw new Error("Dá um nome à pista (até 64 caracteres).");
  if (
    track.markers.length < 2 ||
    track.markers.some(
      (mark, index) =>
        !timestamps.has(mark) ||
        (index > 0 && mark <= track.markers[index - 1]),
    )
  ) {
    throw new Error(
      "Coloca a partida, os setores e a meta por ordem no percurso.",
    );
  }
}

export function measureTrack(points: Point[], markers: number[]) {
  const gaps = new Set<number>();
  for (let index = 1; index < points.length; index++) {
    if (points[index].timestamp - points[index - 1].timestamp > MAX_GPS_GAP_MS)
      gaps.add(points[index].timestamp);
  }
  return markers.slice(1).map((end, index) => ({
    durationMs: end - markers[index],
    gpsGap: Array.from(gaps).some((gap) => gap > markers[index] && gap <= end),
  }));
}

export function formatDuration(ms: number) {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
