import { useEffect, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import * as Location from "expo-location";
import { MAP_H, MAP_W, ME, fromLatLon } from "../data/terrain";

/*
 * A tua posição no mapa.
 * Só lê o GPS se já deste permissão; nunca a pede sozinha. Pedir é com askPosition(),
 * chamada quando tocas em "localizar". No browser não há GPS: fica a posição de demonstração.
 */
export type Here = {
  x: number;
  y: number;
  accuracy: number | null;
  /** true se é a posição de demonstração (sem GPS, sem permissão, ou fora da zona do mapa). */
  demo: boolean;
  /** true se o GPS deu posição real, mas longe das pistas de exemplo (os montes de Braga). */
  outside: boolean;
};

const DEMO: Here = { x: ME.x, y: ME.y, accuracy: null, demo: true, outside: false };
let here: Here = DEMO;
let sub: Location.LocationSubscription | null = null;
let users = 0;
const listeners = new Set<() => void>();
const set = (h: Here) => {
  here = h;
  listeners.forEach((l) => l());
};

function onFix(p: Location.LocationObject) {
  const q = fromLatLon(p.coords.latitude, p.coords.longitude);
  const inside = q.x >= 0 && q.y >= 0 && q.x <= MAP_W && q.y <= MAP_H;
  // A posição é sempre a real: o mapa acompanha-te para onde fores.
  set({ x: q.x, y: q.y, accuracy: p.coords.accuracy ?? null, demo: false, outside: !inside });
}

async function start() {
  if (Platform.OS === "web" || sub) return;
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted || users === 0) return;
    sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 3000, distanceInterval: 3 }, onFix);
    if (users === 0) stop();
  } catch {
    // Sem GPS: fica a demonstração.
  }
}
function stop() {
  sub?.remove();
  sub = null;
}

/** Pede a permissão de localização (ao tocar em "localizar"). Devolve true se ficou autorizada. */
export async function askPosition(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.granted && users > 0) await start();
  return perm.granted;
}

/** Posição atual enquanto o ecrã estiver aberto. O GPS desliga quando nenhum ecrã a usa. */
export function usePosition(): Here {
  useEffect(() => {
    users++;
    void start();
    return () => {
      users--;
      if (users === 0) stop();
    };
  }, []);
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => here,
    () => here,
  );
}
