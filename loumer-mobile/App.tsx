import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  View,
} from "react-native";
import { Action, Copy, palette } from "./theme";
import { GpsStatus, Wordmark } from "./Brand";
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

export default function App() {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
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
    <SafeAreaView style={[styles.safe, Platform.OS === 'web' && styles.previewShell]}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.screen}
      >
        <Wordmark />
        {Platform.OS === 'web' && <Copy style={styles.secondary}>Pré-visualização · percurso e GPS simulados</Copy>}
        {selectedRide ? (
          <>
            <Pressable
              onPress={() => {
                setSelected(null);
                scroll.current?.scrollTo({ y: 0, animated: false });
              }}
              accessibilityRole="button"
              style={styles.back}
            >
              <Copy style={styles.link}>Voltar às descidas</Copy>
            </Pressable>
            <Copy style={styles.secondary}>
              {formatDate(selectedRide.started)} · {points.length} pontos GPS
            </Copy>
            {selectedRide.status === "saved" && points.length >= 2 ? (
              <TrackEditor
                key={selectedRide.id}
                rideId={selectedRide.id}
                points={points}
              />
            ) : (
              <Copy>
                Pontos insuficientes para criar uma pista nesta gravação.
              </Copy>
            )}
          </>
        ) : (
          <>
            <View style={styles.recorder}>
              <Copy accessibilityRole="header" style={styles.heading}>
                {active ? "A gravar" : "Gravar descida"}
              </Copy>
              {active ? (
                <>
                  <GpsStatus
                    fixed={
                      running === true &&
                      !!lastPoint &&
                      Date.now() - lastPoint.timestamp <= 30_000
                    }
                    label={
                      running === false
                        ? "Serviço de localização parado"
                        : lastPoint
                          ? Date.now() - lastPoint.timestamp > 30_000
                            ? "Último ponto há mais de 30 segundos"
                            : `${activePoints.length} pontos guardados`
                          : "À espera do primeiro ponto GPS"
                    }
                  />
                  {lastPoint && (
                    <Copy style={styles.secondary}>
                      Último ponto às{" "}
                      {new Date(lastPoint.timestamp).toLocaleTimeString(
                        "pt-PT",
                      )}
                      {lastPoint.accuracy === null
                        ? ""
                        : ` · precisão ±${Math.round(lastPoint.accuracy)} m`}
                    </Copy>
                  )}
                  <Action
                    primary
                    title="Terminar e guardar"
                    disabled={busy}
                    onPress={() => void act(stopRide)}
                  />
                </>
              ) : (
                <>
                  <Copy style={styles.secondary}>
                    Espera pelo sinal GPS antes de guardar o telemóvel no bolso.
                  </Copy>
                  <Action
                    primary
                    title="Começar a gravar"
                    disabled={busy}
                    onPress={() => void act(startRide)}
                  />
                </>
              )}
              {busy && (
                <ActivityIndicator
                  color={palette.accent}
                  accessibilityLabel="A preparar gravação"
                />
              )}
              {error && <Copy style={styles.error}>{error}</Copy>}
            </View>
            <View style={styles.history}>
              <Copy accessibilityRole="header" style={styles.section}>
                Descidas
              </Copy>
              {!rides.some(
                (ride) => ride.status === "saved" || ride.status === "empty",
              ) && (
                <Copy style={styles.secondary}>
                  As tuas descidas guardadas aparecem aqui.
                </Copy>
              )}
              {rides
                .filter(
                  (ride) => ride.status === "saved" || ride.status === "empty",
                )
                .map((ride) => (
                  <Pressable
                    key={ride.id}
                    accessibilityRole="button"
                    onPress={() => {
                      setPoints(getPoints(ride.id));
                      setSelected(ride.id);
                    scroll.current?.scrollTo({ y: 0, animated: false });
                    }}
                    style={({ pressed }) => [
                      styles.row,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <Copy style={styles.rowTitle}>
                      {formatDate(ride.started)}
                    </Copy>
                    <Copy style={styles.secondary}>
                      {ride.status === "empty"
                        ? "Sem pontos GPS"
                        : "Ver percurso"}
                    </Copy>
                  </Pressable>
                ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat("pt-PT", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(timestamp);
}

const styles = StyleSheet.create({
  previewShell: { width: '100%', maxWidth: 430, alignSelf: 'center', borderWidth: 1, borderColor: palette.line },
  safe: {
    flex: 1,
    backgroundColor: palette.ground,
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 24) : 0,
  },
  screen: { paddingHorizontal: 22, paddingTop: 18, paddingBottom: 48, gap: 20 },
  recorder: {
    padding: 20,
    backgroundColor: palette.panel,
    borderRadius: 18,
    gap: 14,
  },
  heading: {
    fontSize: 35,
    lineHeight: 42,
    fontWeight: "800",
    letterSpacing: -1.1,
  },
  secondary: { color: palette.quiet },
  link: { color: palette.accent, fontWeight: "700" },
  back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  error: { color: palette.warning },
  history: { gap: 10 },
  section: {
    fontSize: 23,
    lineHeight: 30,
    fontWeight: "800",
    letterSpacing: -0.45,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: palette.line,
    minHeight: 64,
    paddingVertical: 10,
    justifyContent: "center",
    gap: 2,
  },
  rowPressed: { backgroundColor: palette.panel },
  rowTitle: { fontWeight: "700" },
});
