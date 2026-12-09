import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { clock, delta, num, trackById, type Ride, type Track } from "../data/demo";
import { color, difficulty, radius, space } from "../theme/tokens";
import { Badge, DifficultyDot } from "./Controls";
import { Icon } from "./Icon";
import { Tap } from "./Tap";
import { TrackTile } from "./Trace";
import { Txt } from "./Txt";

export function Logo({ size = 26, tint = color.accent }: { size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 34 34" accessible={false}>
      <Path
        d="M4 24 14 9l4 6 3-4 9 13H4Z M13 24l5-8"
        fill="none"
        stroke={tint}
        strokeWidth={2.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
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

/** Cartão de descida para listas. O nome e os dados essenciais à vista. */
export function RideCard({ ride, onPress, wide }: { ride: Ride; onPress: () => void; wide?: boolean }) {
  const size = wide ? 104 : 76;
  return (
    <Tap onPress={onPress} style={[styles.card, styles.rideCard]} accessibilityLabel={`${ride.title}, ${ride.when}`}>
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

/** Cartão de pista para carrosséis. */
export function TrackCard({ track, onPress, width = 236 }: { track: Track; onPress: () => void; width?: number }) {
  const d = difficulty[track.difficulty];
  const fresh = track.reports.find((r) => r.fresh);
  return (
    <Tap onPress={onPress} style={[styles.card, { width, padding: 0 }]} accessibilityLabel={`${track.name}, ${d.label}`}>
      <TrackTile points={track.points} width={width} height={128} tint={color.accent} />
      <View style={{ padding: space.md, gap: 6 }}>
        <View style={styles.trackTitle}>
          <DifficultyDot tint={d.color} />
          <Txt variant="headline" numberOfLines={1} style={{ flex: 1 }}>
            {track.name}
          </Txt>
        </View>
        <Txt variant="footnote" tone="text2" tabular>
          {d.label} · {num(track.lengthKm)} km · −{track.dropM} m
        </Txt>
        {fresh ? (
          <Badge label={`Relato ${fresh.ago}`} tone="warning" icon="alert" />
        ) : (
          <Badge label={`${track.riders} riders`} icon="people" />
        )}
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
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.hairline,
    overflow: "hidden",
  },
});

const styles = StyleSheet.create({
  word: { flexDirection: "row", alignItems: "center", gap: 6 },
  card: { ...cardStyle.card, padding: space.sm },
  rideCard: { flexDirection: "row", alignItems: "center", gap: space.md },
  rideBody: { flex: 1, gap: 2 },
  rideTime: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  trackTitle: { flexDirection: "row", alignItems: "center", gap: 8 },
});
