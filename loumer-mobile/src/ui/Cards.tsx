import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { clock, delta, num, trackById, type Ride, type Track } from "../data/demo";
import { LinearGradient } from "expo-linear-gradient";
import { useZoomOpen } from "../nav/useZoomOpen";
import { color, difficulty, elevation, radius, rim, space } from "../theme/tokens";
import { Badge, DifficultyDot } from "./Controls";
import { Icon } from "./Icon";
import { Tap } from "./Tap";
import { TrackTile } from "./Trace";
import { Txt } from "./Txt";

/**
 * Sinal do Loumer (direção "Traçado"): um L desenhado como uma descida.
 * Anel na partida, curvas, ponto na meta. É a mesma gramática dos traçados das pistas.
 * Abaixo de 28 px o traço engrossa para continuar legível.
 */
export function Logo({ size = 26, tint = color.accent }: { size?: number; tint?: string }) {
  const small = size < 28;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx={21} cy={9} r={small ? 4.2 : 3.6} stroke={tint} strokeWidth={small ? 4.6 : 3.2} fill="none" />
      <Path
        d="M21 13 C 31 20, 11 27, 21 34 C 29 40, 15 46, 21 52 L 45 52"
        fill="none"
        stroke={tint}
        strokeWidth={small ? 9 : 7}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Circle cx={51} cy={52} r={small ? 6.2 : 4.8} fill={tint} />
    </Svg>
  );
}

export function Wordmark() {
  return (
    <View style={styles.word} accessibilityLabel="Loumer">
      <Logo />
      <Txt variant="title3" style={{ letterSpacing: -0.6, fontWeight: "800" }}>
        Loumer
      </Txt>
    </View>
  );
}

/** Tempo da pista com a diferença para o melhor. */
export function RideDelta({ ride }: { ride: Ride }) {
  if (ride.kind === "passeio") return <Badge label="Passeio completo" />;
  if (ride.pr) return <Badge label="Recorde pessoal" tone="success" icon="trophy" />;
  if (ride.deltaBest === null) return null;
  return <Badge label={`${delta(ride.deltaBest)} vs. melhor`} tone={ride.deltaBest <= 0 ? "success" : "danger"} />;
}

/**
 * Linha de descida para listas: sem cartão, separada por uma linha fina.
 * Menos caixas, mais conteúdo. Toca e o detalhe nasce da própria linha.
 */
export function RideRow({ ride, last }: { ride: Ride; last?: boolean }) {
  const { ref, open } = useZoomOpen();
  const time = clock(ride.trackTime ?? ride.totalTime, ride.trackTime !== null);
  return (
    <Tap
      ref={ref}
      onPress={() => open({ name: "ride", id: ride.id })}
      scaleTo={0.98}
      style={styles.row}
      accessibilityLabel={`${ride.title}, ${ride.when}, ${time}`}
    >
      <TrackTile points={ride.points} width={58} height={58} radius={16} tint={color.accent} pins={false} />
      <View style={[styles.rowBody, !last && styles.rowLine]}>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt variant="headline" numberOfLines={1}>
            {ride.title}
          </Txt>
          <Txt variant="footnote" tone="text2" tabular numberOfLines={1}>
            {ride.when} · {num(ride.distanceKm)} km · −{ride.dropM} m
          </Txt>
        </View>
        <View style={{ alignItems: "flex-end", gap: 3 }}>
          <Txt variant="title3" tabular>
            {time}
          </Txt>
          <RowDelta ride={ride} />
        </View>
      </View>
    </Tap>
  );
}

function RowDelta({ ride }: { ride: Ride }) {
  if (ride.kind === "passeio") return <Txt variant="caption" tone="text3">Passeio</Txt>;
  if (ride.pr) return <Txt variant="caption" tone="success">Recorde</Txt>;
  if (ride.deltaBest === null) return null;
  return <Txt variant="caption" tabular tone={ride.deltaBest <= 0 ? "success" : "danger"}>{delta(ride.deltaBest)}</Txt>;
}

/** Cartão de descida (usado no perfil e onde ainda faz sentido uma caixa). */
export function RideCard({ ride, onPress, wide }: { ride: Ride; onPress?: () => void; wide?: boolean }) {
  const { ref, open } = useZoomOpen();
  const size = wide ? 104 : 76;
  return (
    <Tap ref={ref} onPress={onPress ?? (() => open({ name: "ride", id: ride.id }))} style={[styles.card, styles.rideCard]} accessibilityLabel={`${ride.title}, ${ride.when}`}>
      <TrackTile points={ride.points} width={size} height={size} radius={radius.md} tint={color.accent} />
      <View style={styles.rideBody}>
        <Txt variant="caption" tone="text2">
          {ride.when.toUpperCase()}
        </Txt>
        <Txt variant="headline" numberOfLines={1}>
          {ride.title}
        </Txt>
        <View style={styles.rideTime}>
          <Txt variant={wide ? "title1" : "title2"} tabular>
            {clock(ride.trackTime ?? ride.totalTime, ride.trackTime !== null)}
          </Txt>
          {wide && <RideDelta ride={ride} />}
        </View>
        <Txt variant="footnote" tone="text2" tabular numberOfLines={1}>
          {num(ride.distanceKm)} km · −{ride.dropM} m · {num(ride.maxSpeed)} km/h
        </Txt>
        {!wide && (
          <View style={{ marginTop: 4 }}>
            <RideDelta ride={ride} />
          </View>
        )}
      </View>
      <Icon name="chevronRight" size={16} tint={color.text3} strokeWidth={2.2} />
    </Tap>
  );
}

/** Cartão de pista para carrosséis. O mapa ocupa quase tudo; o texto fica por cima, em baixo. */
export function TrackCard({ track, onPress, width = 236 }: { track: Track; onPress?: () => void; width?: number }) {
  const { ref, open } = useZoomOpen();
  const d = difficulty[track.difficulty];
  const fresh = track.reports.find((r) => r.fresh);
  const h = Math.round(width * 1.18);
  return (
    <Tap
      ref={ref}
      onPress={onPress ?? (() => open({ name: "track", id: track.id }))}
      style={[styles.trackCard, { width, height: h }]}
      accessibilityLabel={`${track.name}, ${d.label}`}
    >
      <TrackTile points={track.points} width={width} height={h} tint={color.accent} />
      <LinearGradient
        colors={["rgba(10,13,15,0)", "rgba(10,13,15,0.75)", "rgba(10,13,15,0.96)"]}
        locations={[0.35, 0.7, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.trackText}>
        {fresh ? <Badge label={`Relato ${fresh.ago}`} tone="warning" icon="alert" /> : <Badge label={`${track.riders} riders`} icon="people" />}
        <View style={styles.trackTitle}>
          <DifficultyDot tint={d.color} />
          <Txt variant="title3" numberOfLines={1} style={{ flex: 1 }}>
            {track.name}
          </Txt>
        </View>
        <Txt variant="footnote" tone="text2" tabular>
          {d.label} · {num(track.lengthKm)} km · −{track.dropM} m
        </Txt>
      </View>
    </Tap>
  );
}

export function Stat({ label, value, unit, align = "left" }: { label: string; value: string; unit?: string; align?: "left" | "center" }) {
  return (
    <View style={{ gap: 2, alignItems: align === "center" ? "center" : "flex-start", flex: 1 }}>
      <Txt variant="caption" tone="text2">
        {label}
      </Txt>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 3 }}>
        <Txt variant="title2" tabular>
          {value}
        </Txt>
        {unit && (
          <Txt variant="footnote" tone="text2">
            {unit}
          </Txt>
        )}
      </View>
    </View>
  );
}

export const cardStyle = StyleSheet.create({
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.xl,
    overflow: "hidden",
    ...rim,
  },
});

const styles = StyleSheet.create({
  word: { flexDirection: "row", alignItems: "center", gap: 6 },
  card: { ...cardStyle.card, padding: space.sm },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairlineStrong },
  trackCard: { borderRadius: radius.xxl, overflow: "hidden", backgroundColor: color.mapBg, ...rim, ...elevation.mid },
  trackText: { position: "absolute", left: 0, right: 0, bottom: 0, padding: space.md, gap: 6, alignItems: "flex-start" },
  rideCard: { flexDirection: "row", alignItems: "center", gap: space.md },
  rideBody: { flex: 1, gap: 2 },
  rideTime: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  trackTitle: { flexDirection: "row", alignItems: "center", gap: 8 },
});
