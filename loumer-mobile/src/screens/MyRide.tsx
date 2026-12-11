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
import { addRun, deleteRide, rideTrail, useMyRides } from "../state/myRides";
import { potential, type Run } from "../state/detect";
import type { Pt } from "../data/geo";
import { METERS_PER_UNIT } from "../data/terrain";
import { sectorColor, timeColor } from "../theme/sectors";
import { bestOf, whenLabel } from "../state/myRidesShared";
import { FEELS, defaultTitle, forgetRideDetails, useRideDetails } from "../state/rideDetails";
import { useGarage } from "../state/garage";
import { rateUnit } from "../state/setup";
import { refreshRecords } from "../state/userTracks";

/**
 * Uma gravação tua: o percurso no mapa, os números medidos pelo GPS e,
 * se passaste por pistas conhecidas, o tempo de cada descida com os setores.
 */

const delta = (d: number) => `${d < 0 ? "−" : "+"}${Math.abs(d).toFixed(1).replace(".", ",")} s`;
/** Uma descida dentro da volta: pista, tempo e setores (cada setor com a sua cor; tempos com cores de F1). */
function RunBlock({ run, best }: { run: Run; best: { best: number | null; sectors: number[] | null } }) {
  const track = tracks.find((t) => t.id === run.trackId);
  // Verde se bateste o teu melhor de antes, vermelho se não; branco quando não há com que comparar.
  const tc = (v: number, b: number | null | undefined) => (b == null ? color.text : v <= b ? timeColor.pb : timeColor.slow);
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.row}>
        {track && <DifficultyMark level={track.difficulty} size={11} />}
        <T s={17} w="600" style={{ flex: 1 }}>{track?.name ?? run.trackId}</T>
        <T s={24} w="800" num c={run.manual ? color.text : tc(run.time, best.best)}>{clock(run.time, true)}</T>
      </View>
      {run.manual ? (
        <T s={13} lh={19} c={color.text2}>Associada por ti. A volta não passou pela partida e pela meta da pista, por isso o tempo é o da gravação inteira e não há setores.</T>
      ) : (
        <>
          <T s={13} num c={color.text2}>
            {best.best === null ? "A tua primeira descida nesta pista" : `${delta(run.time - best.best)} do teu melhor de antes (${clock(best.best, true)})`}
          </T>
          {potential(run) !== null && (
            <View style={styles.potential}>
              <View style={{ flex: 1, gap: 2 }}>
                <T s={14} w="700">Volta potencial</T>
                <T s={12} lh={17} c={color.text2}>Soma dos teus melhores setores completos nesta volta. Repetiste setores, por isso a volta conta o tempo todo.</T>
              </View>
              <T s={20} w="800" num c={timeColor.best}>{clock(potential(run) as number, true)}</T>
            </View>
          )}
          <View style={styles.row}>
            {run.sectors.map((v, k) => (
              <View key={k} style={{ flex: 1, gap: 6 }}>
                <View style={{ height: 4, borderRadius: 2, backgroundColor: sectorColor(k) }} />
                <T s={12} c={color.text2}>S{k + 1}</T>
                <T s={15} w="700" num c={tc(v, best.sectors?.[k])}>{clock(v, true)}</T>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

/** Sem pista detetada: propõe as pistas mais perto do sítio onde a volta começou, para associares. */
function Associate({ rideId, started, seconds, trail }: { rideId: number; started: number; seconds: number; trail: Pt[] }) {
  const near = useMemo(() => {
    const s = trail[0];
    if (!s) return [];
    return tracks
      .map((t) => ({ t, m: Math.hypot(t.points[0][0] - s[0], t.points[0][1] - s[1]) * METERS_PER_UNIT }))
      .sort((a, b) => a.m - b.m)
      .slice(0, 4);
  }, [trail]);
  return (
    <View style={{ gap: 6 }}>
      <T s={22} w="800" ls={-0.02}>Não detetámos nenhuma pista</T>
      <T s={14} lh={20} c={color.support}>
        A volta não passou pela partida e pela meta de nenhuma pista que conheçamos. Se desceste uma, associa-a aqui.
      </T>
      <View style={{ marginTop: 12 }}>
        {near.map(({ t, m }, i) => (
          <Tap
            key={t.id}
            onPress={() => addRun(rideId, { trackId: t.id, started, time: seconds, sectors: [], manual: true })}
            scaleTo={0.98}
            feedback="select"
            style={[styles.pick, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairlineStrong }]}
            accessibilityLabel={`Associar ${t.name}`}
          >
            <DifficultyMark level={t.difficulty} size={10} />
            <View style={{ flex: 1 }}>
              <T s={16} w="600">{t.name}</T>
              <T s={12} c={color.text2}>{t.zone} · partida a {m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`}</T>
            </View>
            <T s={14} w="700" c={color.accent}>Associar</T>
          </Tap>
        ))}
      </View>
    </View>
  );
}

export function MyRideScreen({ id }: { id: number }) {
  const { width } = useWindowDimensions();
  const { pop } = useNav();
  const all = useMyRides();
  const ride = all.find((r) => r.id === id);
  const trail = useMemo(() => (ride ? rideTrail(ride.id) : []), [ride]);
  const [confirm, setConfirm] = useState(false);
  const { push } = useNav();
  const det = useRideDetails(id);
  const garage = useGarage();
  if (!ride) {
    return (
      <Page title="Gravação">
        <T s={15} c={color.text2} style={{ paddingHorizontal: layout.gutter, marginTop: 20 }}>Esta gravação já não existe.</T>
      </Page>
    );
  }
  const mapW = width - layout.gutter * 2;
  const firstTrack = ride.runs[0] ? tracks.find((t) => t.id === ride.runs[0].trackId) : undefined;
  const bike = garage.find((b) => b.id === det.bikeId);
  const stats: [string, string, string][] = [
    [num(ride.distanceM / 1000, 2), " km", "Distância"],
    [`−${Math.round(ride.dropM)}`, " m", "Desnível"],
    [String(Math.round(ride.maxSpeed)), " km/h", "Máxima"],
    [ride.seconds > 0 ? num(ride.distanceM / 1000 / (ride.seconds / 3600), 1) : "0", " km/h", "Média"],
  ];
  return (
    <Page
      title={ride.mode === "descida" ? "Descida" : "Passeio"}
      right={
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {ride.demo && <Demo />}
          <Tap onPress={() => push({ name: "share", id: `my:${ride.id}`, modal: true })} hitSlop={10} scaleTo={0.94} accessibilityLabel="Partilhar volta">
            <T s={15} w="600" c={color.accent}>Partilhar</T>
          </Tap>
          <Tap onPress={() => push({ name: "editRide", id: String(ride.id) })} hitSlop={10} scaleTo={0.94} accessibilityLabel="Editar volta">
            <T s={15} w="600" c={color.accent}>Editar</T>
          </Tap>
        </View>
      }
    >
      <View style={{ paddingHorizontal: layout.gutter }}>
        <Animated.View entering={rise(0)}>
          <T s={26} lh={30} w="800" ls={-0.03}>{det.title ?? defaultTitle(ride.started, ride.mode, firstTrack?.name)}</T>
          <T s={14} c={color.text2} style={{ marginTop: 4 }}>
            {[whenLabel(ride.started), bike?.name, det.feel ? FEELS[det.feel - 1] : null, det.private ? "Só tu vês" : null].filter(Boolean).join(" · ")}
          </T>
          {det.notes ? <T s={15} lh={22} c={color.support} style={{ marginTop: 10 }}>{det.notes}</T> : null}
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
        {det.setup && (
          <Animated.View entering={rise(3)} style={styles.setup}>
            <T s={13} w="600" c={color.text2}>Setup nesta volta{bike ? ` · ${bike.name}` : ""}</T>
            {[
              ["Pneus", `${det.setup.frontPsi} psi frente · ${det.setup.rearPsi} psi trás`],
              ["Forqueta", `${det.setup.forkRate} ${rateUnit("fork", det.setup.forkSpring)} · SAG ${det.setup.forkSag} % · ret. ${det.setup.forkRebound} · comp. ${det.setup.forkComp}`],
              ["Amortecedor", `${det.setup.shockRate} ${rateUnit("shock", det.setup.shockSpring)} · SAG ${det.setup.shockSag} % · ret. ${det.setup.shockRebound} · comp. ${det.setup.shockComp}`],
            ].map(([k, v]) => (
              <View key={k} style={{ flexDirection: "row", gap: 10, paddingVertical: 6 }}>
                <T s={14} c={color.text2} style={{ width: 96 }}>{k}</T>
                <T s={14} w="600" num style={{ flex: 1 }}>{v}</T>
              </View>
            ))}
          </Animated.View>
        )}
        <Animated.View entering={rise(3)} style={{ marginTop: 30 }}>
          {ride.runs.length > 0 ? (
            <View style={{ gap: 22 }}>
              <T s={22} w="800" ls={-0.02}>
                {ride.runs.every((x) => x.manual) ? "Pista associada" : ride.runs.length === 1 ? "Detetámos uma pista" : `Detetámos ${ride.runs.length} descidas`}
              </T>
              {ride.runs.map((run, i) => <RunBlock key={i} run={run} best={bestOf(all, run.trackId, ride.id)} />)}
            </View>
          ) : (
            <Associate rideId={ride.id} started={ride.started} seconds={ride.seconds} trail={trail} />
          )}
        </Animated.View>
        {trail.length > 10 && (
          <Tap onPress={() => push({ name: "createTrack", id: String(ride.id) })} scaleTo={0.98} feedback="select" style={styles.create} accessibilityLabel="Criar pista com um troço desta volta">
            <View style={{ flex: 1, gap: 2 }}>
              <T s={16} w="700">Criar pista com esta volta</T>
              <T s={13} lh={18} c={color.text2}>Escolhe o troço, os setores e o nome. Passa a ser detetada nas tuas gravações.</T>
            </View>
            <T s={22} w="700" c={color.accent}>+</T>
          </Tap>
        )}
        <T s={13} lh={19} num c={color.text2} style={{ marginTop: 22 }}>
          {ride.points} pontos de GPS{ride.demo ? " · gravação simulada no browser" : " · guardada neste telemóvel"}.
        </T>
        <Tap
          onPress={() => {
            if (!confirm) return setConfirm(true);
            deleteRide(ride.id);
            forgetRideDetails(ride.id);
            refreshRecords();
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
  potential: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, backgroundColor: color.surface },
  create: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 26, padding: 16, borderRadius: 18, backgroundColor: color.surface },
  setup: { marginTop: 24, padding: 14, borderRadius: 16, backgroundColor: color.surface, gap: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 18, marginTop: 22 },
  cell: { width: "50%", gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  pick: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  // Margem em baixo para o botão não ficar escondido pela barra de separadores.
  delete: { marginTop: 28, marginBottom: 120, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", backgroundColor: color.surface3 },
});
