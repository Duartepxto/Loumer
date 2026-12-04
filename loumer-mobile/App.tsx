import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Button,
  SafeAreaView,
  ScrollView,
  Text,
  View,
} from "react-native";
import Svg, { Polyline, Circle } from "react-native-svg";
import { TrackEditor } from "./TrackEditor";
import {
  getActive,
  getError,
  getPoints,
  getRides,
  serviceRunning,
  startRide,
  stopRide,
  type Point,
  type Ride,
} from "./recording";

function Route({ points }: { points: Point[] }) {
  if (points.length < 2)
    return (
      <Text>
        Ainda não existem pontos suficientes para desenhar o percurso.
      </Text>
    );
  const lats = points.map((p) => p.latitude),
    lons = points.map((p) => p.longitude);
  const minLat = Math.min(...lats),
    maxLat = Math.max(...lats),
    minLon = Math.min(...lons),
    maxLon = Math.max(...lons);
  const span = Math.max(
    maxLat - minLat,
    (maxLon - minLon) * Math.cos((minLat * Math.PI) / 180),
    0.00001,
  );
  const xy = points.map((p) => [
    150 +
      (((p.longitude - (minLon + maxLon) / 2) *
        Math.cos((minLat * Math.PI) / 180)) /
        span) *
        250,
    150 - ((p.latitude - (minLat + maxLat) / 2) / span) * 250,
  ]);
  return (
    <Svg width="300" height="300" style={{ backgroundColor: "#eee" }}>
      <Polyline
        points={xy.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="#245bd6"
        strokeWidth="3"
      />
      <Circle cx={xy[0][0]} cy={xy[0][1]} r="5" fill="green" />
      <Circle
        cx={xy[xy.length - 1][0]}
        cy={xy[xy.length - 1][1]}
        r="5"
        fill="red"
      />
    </Svg>
  );
}
export default function App() {
  const [rides, setRides] = useState<Ride[]>([]),
    [selected, setSelected] = useState<number | null>(null),
    [points, setPoints] = useState<Point[]>([]),
    [running, setRunning] = useState<boolean | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    try {
      const all = getRides();
      setRides(all);
      const active = getActive();
      if (selected !== null) setPoints(getPoints(selected));
      setError(active ? getError(active.id) : null);
      setRunning(active ? await serviceRunning() : null);
    } catch (e) {
      setError(String(e));
    }
  }, [selected]);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), 3000);
    const sub = AppState.addEventListener("change", () => void refresh());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refresh]);
  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
      await refresh();
    } catch (e) {
      Alert.alert(
        "Não foi possível",
        e instanceof Error ? e.message : String(e),
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  };
  const active = rides.find((r) => r.status === "recording");
  const activePoints = active ? getPoints(active.id) : [];
  const lastPoint = activePoints[activePoints.length - 1];
  const selectedRide = rides.find((ride) => ride.id === selected);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Text style={{ fontSize: 28, fontWeight: "bold" }}>Loumer</Text>
        <Text>Gravação de descidas · versão de teste</Text>
        {busy ? (
          <ActivityIndicator />
        ) : active ? (
          <>
            <Text>
              Gravação iniciada: {new Date(active.started).toLocaleString()}
            </Text>
            <Text>
              {running
                ? "Serviço de localização ativo"
                : "Atenção: serviço de localização parado. Guarda a gravação e verifica o GPS."}
            </Text>
            <Text>Pontos guardados: {activePoints.length}</Text>
            <Text>
              {lastPoint
                ? `Último ponto: ${new Date(lastPoint.timestamp).toLocaleTimeString()} · precisão ${lastPoint.accuracy == null ? "desconhecida" : `±${Math.round(lastPoint.accuracy)} m`}`
                : "Ainda sem pontos GPS. Aguarda sinal antes de começar a descer."}
            </Text>
            {lastPoint && Date.now() - lastPoint.timestamp > 30000 ? (
              <Text style={{ color: "#a00" }}>
                O GPS não atualiza há mais de 30 segundos. A gravação pode estar
                incompleta.
              </Text>
            ) : null}
            <Button
              title="Terminar e guardar"
              onPress={() => void act(stopRide)}
            />
          </>
        ) : (
          <Button
            title="Começar a gravar"
            onPress={() => void act(startRide)}
          />
        )}
        {error && <Text style={{ color: "#a00" }}>Aviso: {error}</Text>}
        <Text>
          O sinal GPS e a bateria podem afetar a gravação. Mantém a notificação
          ativa durante a descida.
        </Text>
        <Text style={{ fontSize: 20, fontWeight: "bold" }}>
          Gravações guardadas
        </Text>
        {rides
          .filter((r) => r.status !== "failed")
          .map((r) => (
            <View key={r.id} style={{ paddingVertical: 8 }}>
              <Button
                title={`${new Date(r.started).toLocaleString()} · ${r.status === "recording" ? "em curso" : r.status === "empty" ? "sem pontos GPS" : "guardada"}`}
                onPress={() => {
                  setSelected(r.id);
                  setPoints(getPoints(r.id));
                }}
              />
            </View>
          ))}
        {selected !== null && (
          <>
            <Text style={{ fontWeight: "bold" }}>
              Percurso · {points.length} pontos
            </Text>
            {selectedRide?.status === "saved" && points.length >= 2 ? (
              <TrackEditor key={selected} rideId={selected} points={points} />
            ) : (
              <Route points={points} />
            )}
            <Text>
              Desenho GPS, sem mapa de fundo. Os pontos são guardados com data,
              precisão, altitude e velocidade quando fornecidas pelo telemóvel.
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
