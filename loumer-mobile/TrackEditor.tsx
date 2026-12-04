import { useMemo, useState } from "react";
import { Alert, Pressable, TextInput, View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";
import { Action, Copy, palette } from "./theme";
import { getTrack, saveTrack, type Point } from "./recording";
import { formatDuration, measureTrack } from "./track";

export function TrackEditor({
  rideId,
  points,
}: {
  rideId: number;
  points: Point[];
}) {
  const [saved, setSaved] = useState(() => getTrack(rideId));
  const [name, setName] = useState(saved?.name ?? "");
  const [start, setStart] = useState(saved?.markers[0] ?? points[0].timestamp);
  const [end, setEnd] = useState(
    saved?.markers.at(-1) ?? points.at(-1)!.timestamp,
  );
  const [sectors, setSectors] = useState(saved?.markers.slice(1, -1) ?? []);
  const [cursor, setCursor] = useState(0);
  const [editing, setEditing] = useState(!saved);
  const picked = points[cursor].timestamp;
  const markers = [start, ...sectors, end];
  const results = measureTrack(points, markers);
  const positions = useMemo(() => {
    const origin = points[0];
    const coordinates = points.map((p) => [
      (p.longitude - origin.longitude) *
        Math.cos((origin.latitude * Math.PI) / 180),
      origin.latitude - p.latitude,
    ]);
    let minX = 0,
      maxX = 0,
      minY = 0,
      maxY = 0;
    for (const [x, y] of coordinates) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const scale = Math.min(
      280 / Math.max(maxX - minX, 1e-8),
      180 / Math.max(maxY - minY, 1e-8),
    );
    return coordinates.map(([x, y]) => [
      160 + (x - (minX + maxX) / 2) * scale,
      110 + (y - (minY + maxY) / 2) * scale,
    ]);
  }, [points]);
  const [width, setWidth] = useState(0);
  const save = () => {
    try {
      const track = { rideId, name: name.trim(), markers };
      saveTrack(track);
      setSaved(track);
      setEditing(false);
    } catch (error) {
      Alert.alert(
        "Não foi possível guardar",
        error instanceof Error ? error.message : String(error),
      );
    }
  };
  return (
    <View style={{ gap: 12 }}>
      <Copy style={{ fontSize: 24, fontWeight: "700" }}>
        {editing ? "Editar pista" : saved?.name}
      </Copy>
      {editing && (
        <TextInput
          accessibilityLabel="Nome da pista"
          placeholder="Nome da pista"
          placeholderTextColor={palette.quiet}
          value={name}
          onChangeText={setName}
          maxLength={64}
          style={{
            borderWidth: 1,
            borderColor: palette.line,
            color: palette.ink,
            backgroundColor: palette.panel,
            padding: 12,
            borderRadius: 8,
          }}
        />
      )}
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{
          height: 220,
          backgroundColor: palette.panel,
          borderRadius: 14,
          overflow: "hidden",
        }}
      >
        <Svg
          width="100%"
          height="220"
          viewBox="0 0 320 220"
          preserveAspectRatio="none"
          pointerEvents="none"
        >
          <Polyline
            points={positions.map((p) => p.join(",")).join(" ")}
            stroke={palette.line}
            strokeWidth={2}
            fill="none"
          />
          <Polyline
            points={positions
              .filter(
                (_, index) =>
                  points[index].timestamp >= start &&
                  points[index].timestamp <= end,
              )
              .map((p) => p.join(","))
              .join(" ")}
            stroke={palette.route}
            strokeWidth={4}
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {markers.map((mark, index) => {
            const point =
              positions[points.findIndex((p) => p.timestamp === mark)];
            return point ? (
              <Circle
                key={mark}
                cx={point[0]}
                cy={point[1]}
                r={5}
                fill={
                  index === 0
                    ? palette.start
                    : mark === end
                      ? palette.end
                      : palette.accent
                }
                stroke={palette.ground}
                strokeWidth={2}
              />
            ) : null;
          })}
          {editing && (
            <Circle
              cx={positions[cursor][0]}
              cy={positions[cursor][1]}
              r={9}
              fill="none"
              stroke={palette.ink}
              strokeWidth={2}
            />
          )}
        </Svg>
        {editing && (
          <Pressable
            accessible={false}
            style={{ position: "absolute", inset: 0 }}
            onPress={({ nativeEvent }) => {
              if (!width) return;
              const x = (nativeEvent.locationX * 320) / width,
                y = nativeEvent.locationY;
              let nearest = 0,
                best = Infinity;
              positions.forEach(([px, py], index) => {
                const distance =
                  (((px - x) * width) / 320) ** 2 + (py - y) ** 2;
                if (distance < best) {
                  best = distance;
                  nearest = index;
                }
              });
              setCursor(nearest);
            }}
          />
        )}
      </View>
      {editing && (
        <>
          <Copy>
            Toca no traçado ou ajusta o ponto pelos botões. Selecionado aos{" "}
            {formatDuration(picked - points[0].timestamp)}.
          </Copy>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Action
              title="Ponto anterior"
              disabled={cursor === 0}
              onPress={() => setCursor((i) => Math.max(0, i - 1))}
            />
            <Action
              title="Ponto seguinte"
              disabled={cursor === points.length - 1}
              onPress={() =>
                setCursor((i) => Math.min(points.length - 1, i + 1))
              }
            />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Action
              title="Marcar partida"
              disabled={picked >= end}
              onPress={() => {
                setStart(picked);
                setSectors((marks) => marks.filter((mark) => mark > picked));
              }}
            />
            <Action
              title="Marcar meta"
              disabled={picked <= start}
              onPress={() => {
                setEnd(picked);
                setSectors((marks) => marks.filter((mark) => mark < picked));
              }}
            />
            <Action
              title="Dividir setor"
              disabled={
                picked <= start || picked >= end || sectors.includes(picked)
              }
              onPress={() =>
                setSectors((marks) => [...marks, picked].sort((a, b) => a - b))
              }
            />
          </View>
          {sectors.map((mark, index) => (
            <Action
              key={mark}
              title={`Remover divisão ${index + 1}`}
              onPress={() =>
                setSectors((marks) => marks.filter((value) => value !== mark))
              }
            />
          ))}
        </>
      )}
      <Copy style={{ fontSize: 20, fontWeight: "700" }}>
        {formatDuration(end - start)} · Tempo de pista
      </Copy>
      {results.map((sector, index) => (
        <Copy key={markers[index]}>
          Setor {index + 1} · {formatDuration(sector.durationMs)}
          {sector.gpsGap ? " · com falha de sinal" : ""}
        </Copy>
      ))}
      <Copy>
        Tempo entre os marcadores, incluindo eventuais paragens dentro da pista.
      </Copy>
      {editing ? (
        <Action primary title="Guardar pista" onPress={save} />
      ) : (
        <Action
          title="Editar partida, meta e setores"
          onPress={() => setEditing(true)}
        />
      )}
    </View>
  );
}
