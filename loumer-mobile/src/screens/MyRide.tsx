import { useMemo, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";
import { clock, num } from "../data/demo";
import { useNav } from "../nav/nav";
import { rise } from "../theme/motion";
import { color, layout } from "../theme/tokens";
import { Demo, Page, T } from "../ui/Kit";
import { Tap } from "../ui/Tap";
import { TrackTile } from "../ui/Trace";
import { deleteRide, rideTrail, useMyRides } from "../state/myRides";
import { whenLabel } from "../state/myRidesShared";

/**
 * Uma gravação tua: o percurso no mapa e os números medidos pelo GPS.
 * Sem pista, setores nem comparações: isso precisa da deteção de pistas, que ainda não existe.
 */
export function MyRideScreen({ id }: { id: number }) {
  const { width } = useWindowDimensions();
  const { pop } = useNav();
  const ride = useMyRides().find((r) => r.id === id);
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
        <T s={13} lh={19} num c={color.text2} style={{ marginTop: 22 }}>
          {ride.points} pontos de GPS{ride.demo ? " · gravação simulada no browser" : " · guardada neste telemóvel"}. A pista e os setores aparecem quando a deteção de pistas estiver ligada.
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
  delete: { marginTop: 28, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", backgroundColor: color.surface3 },
});
