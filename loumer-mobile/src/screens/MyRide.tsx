import { useMemo, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";
import { clock, num, tracks } from "../data/demo";
import { DifficultyMark } from "../ui/DifficultyMark";
import { useNav } from "../nav/nav";
import { rise } from "../theme/motion";
import { color, layout } from "../theme/tokens";
import { Demo, Page, T } from "../ui/Kit";
import { Tap } from "../ui/Tap";
import { TrackTile } from "../ui/Trace";
import { deleteRide, rideTrail, useMyRides } from "../state/myRides";
import { bestOf, whenLabel } from "../state/myRidesShared";

/**
 * Uma gravação tua: o percurso no mapa, os números medidos pelo GPS e,
 * se passaste por pistas conhecidas, o tempo de cada descida com os setores.
 */

const delta = (d: number) => `${d < 0 ? "−" : "+"}${Math.abs(d).toFixed(1).replace(".", ",")} s`;
export function MyRideScreen({ id }: { id: number }) {
  const { width } = useWindowDimensions();
  const { pop } = useNav();
  const all = useMyRides();
  const ride = all.find((r) => r.id === id);
  const trail = useMemo(() => (ride ? rideTrail(ride.id) : []), [ride]);
  const [confirm, setConfirm] = useState(false);
  if (!ride) {
    return (
      <Page title="Gravação">
        <T s={15} c={color.text2} style={{ paddingHorizontal: layout.gutter, marginTop: 20 }}>Esta gravação já não existe.</T>
      </Page>
    );
  }
  const mapW = width - layout.gutter * 2;
  const stats: [string, string, string][] = [
    [num(ride.distanceM / 1000, 2), " km", "Distância"],
    [`−${Math.round(ride.dropM)}`, " m", "Desnível"],
    [String(Math.round(ride.maxSpeed)), " km/h", "Máxima"],
    [ride.seconds > 0 ? num(ride.distanceM / 1000 / (ride.seconds / 3600), 1) : "0", " km/h", "Média"],
  ];
  return (
    <Page title={ride.mode === "descida" ? "Descida" : "Passeio"} right={ride.demo ? <Demo /> : undefined}>
      <View style={{ paddingHorizontal: layout.gutter }}>
        <Animated.View entering={rise(0)}>
          <T s={14} c={color.text2}>{whenLabel(ride.started)}</T>
          <T s={80} lh={84} w="800" ls={-0.06} num style={{ marginLeft: -3 }} adjustsFontSizeToFit numberOfLines={1}>
            {clock(ride.seconds)}
          </T>
        </Animated.View>
        {trail.length > 1 && (
          <Animated.View entering={rise(1)} style={{ marginTop: 14 }}>
            <TrackTile points={trail} width={mapW} height={260} radius={20} tint={ride.mode === "descida" ? color.accent : color.success} attribution={8} />
          </Animated.View>
        )}
        <Animated.View entering={rise(2)} style={styles.grid}>
          {stats.map(([v, u, l]) => (
            <View key={l} style={styles.cell}>
              <T s={28} w="800" ls={-0.03} num>
                {v}
                <T s={14} w="600" c={color.text2}>{u}</T>
              </T>
              <T s={12} c={color.text2}>{l}</T>
            </View>
          ))}
        </Animated.View>
        {ride.runs.length > 0 && (
          <Animated.View entering={rise(3)} style={{ marginTop: 28, gap: 18 }}>
            <T s={13} w="700" c={color.text2}>{ride.runs.length === 1 ? "PISTA" : `${ride.runs.length} DESCIDAS`}</T>
            {ride.runs.map((run, i) => {
              const track = tracks.find((t) => t.id === run.trackId);
              // Comparado com o teu melhor sem contar esta gravação.
              const best = bestOf(all, run.trackId, ride.id);
              return (
                <View key={i} style={{ gap: 10 }}>
                  <View style={styles.row}>
                    {track && <DifficultyMark level={track.difficulty} size={11} />}
                    <T s={17} w="600" style={{ flex: 1 }}>{track?.name ?? run.trackId}</T>
                    <T s={22} w="800" num>{clock(run.time, true)}</T>
                  </View>
                  <T s={13} num c={best.best !== null && run.time <= best.best ? color.accent : color.text2}>
                    {best.best === null ? "A tua primeira descida nesta pista" : `${delta(run.time - best.best)} do teu melhor de antes`}
                  </T>
                  <View style={styles.row}>
                    {run.sectors.map((v, k) => {
                      const b = best.sectors?.[k];
                      return (
                        <View key={k} style={{ flex: 1, gap: 2 }}>
                          <T s={12} c={color.text2}>S{k + 1}</T>
                          <T s={15} w="700" num c={b !== undefined && v <= b ? color.accent : color.text}>{clock(v, true)}</T>
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </Animated.View>
        )}
        <T s={13} lh={19} num c={color.text2} style={{ marginTop: 22 }}>
          {ride.points} pontos de GPS{ride.demo ? " · gravação simulada no browser" : " · guardada neste telemóvel"}.
          {ride.runs.length === 0 && ride.mode === "descida" ? " Não passou pela partida e pela meta de nenhuma pista conhecida." : ""}
        </T>
        <Tap
          onPress={() => {
            if (!confirm) return setConfirm(true);
            deleteRide(ride.id);
            pop();
          }}
          scaleTo={0.97}
          feedback={confirm ? "heavy" : "light"}
          style={[styles.delete, confirm && { backgroundColor: "rgba(230,90,70,0.16)" }]}
          accessibilityLabel={confirm ? "Confirmar apagar gravação" : "Apagar gravação"}
        >
          <T s={15} w="700" c={confirm ? "#F08A78" : color.text2}>{confirm ? "Toca outra vez para apagar de vez" : "Apagar gravação"}</T>
        </Tap>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 18, marginTop: 22 },
  cell: { width: "50%", gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  // Margem em baixo para o botão não ficar escondido pela barra de separadores.
  delete: { marginTop: 28, marginBottom: 120, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", backgroundColor: color.surface3 },
});
