import { useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";

export type RecordingState = "idle" | "live" | "paused" | "saved";
const coral = "#ff9b80";
const ink = "#fff2e8";
const muted = "#bac5c3";
const panels = "#181f23";

function Gauge({ value, compact }: { value: string; compact: boolean }) {
  return (
    <View
      style={[s.gauge, compact && s.gaugeCompact]}
      accessibilityLabel={`Velocidade ${value} quilómetros por hora`}
    >
      <Svg
        style={StyleSheet.absoluteFill}
        height="100%"
        width="100%"
        viewBox="0 0 300 210"
        accessible={false}
      >
        <Defs>
          <LinearGradient id="gauge-coral" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor="#dc7058" />
            <Stop offset="1" stopColor="#ffc1a7" />
          </LinearGradient>
        </Defs>
        <Path
          d="M43 168A110 110 0 1 1 257 168"
          stroke="#263136"
          strokeWidth={8}
          strokeLinecap="round"
          fill="none"
        />
        {value !== "0,0" && (
          <>
            <Path
              d="M43 168A110 110 0 0 1 227 69"
              stroke="url(#gauge-coral)"
              strokeWidth={8}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={227} cy={69} r={4} fill="#ffe1d2" />
          </>
        )}
      </Svg>
      <Text style={[s.speed, compact && s.speedCompact]}>{value}</Text>
      <Text style={s.unit}>km/h</Text>
    </View>
  );
}

export function RecordDesign({
  state,
  update,
  showActivity,
  children,
  bottomInset,
  compact,
}: {
  state: RecordingState;
  update: (state: RecordingState) => void;
  showActivity: () => void;
  children: ReactNode;
  bottomInset: number;
  compact: boolean;
}) {
  const [dialog, setDialog] = useState<"pause" | "finish" | null>(null);
  const active = state === "live" || state === "paused";
  const status = {
    idle: "Pronto a gravar",
    live: "A gravar",
    paused: "Pausado",
    saved: "Demonstração concluída",
  }[state];
  const confirm = () => {
    if (dialog) update(dialog === "pause" ? "paused" : "saved");
    setDialog(null);
  };
  return (
    <View style={[s.layout, compact && s.layoutCompact]}>
      <View style={s.header}>
        <Text accessibilityRole="header" style={s.title}>
          Gravar
        </Text>
        <Text style={s.demo}>DEMONSTRAÇÃO</Text>
      </View>
      <View style={s.statusRow}>
        <View style={[s.badge, active && s.liveBadge]}>
          <View style={[s.dot, state === "live" && s.liveDot]} />
          <Text accessibilityLiveRegion="polite" style={s.badgeText}>
            {status}
          </Text>
        </View>
        <Text style={s.gps}>GPS simulado</Text>
      </View>
      <Gauge value={state === "live" ? "28,4" : "0,0"} compact={compact} />
      <View style={s.metrics}>
        <View style={s.metric}>
          <Text style={s.value}>
            {state === "idle" ? "0,00" : "2,80"}{" "}
            <Text style={s.valueUnit}>km</Text>
          </Text>
          <Text style={s.caption}>Distância</Text>
        </View>
        <View style={s.divide} />
        <View style={s.metric}>
          <Text style={s.value}>
            {state === "idle" ? "—" : "428"}
            {state !== "idle" && <Text style={s.valueUnit}> m</Text>}
          </Text>
          <Text style={s.caption}>Altitude</Text>
        </View>
      </View>
      {children}
      <View style={s.controls}>
        {state === "live" && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pausar"
            onPress={() => setDialog("pause")}
            style={({ pressed }) => [s.pause, pressed && s.pressed]}
          >
            <Svg width={22} height={22} viewBox="0 0 22 22" accessible={false}>
              <Path
                d="M8 5v12M14 5v12"
                stroke={ink}
                strokeWidth={3}
                strokeLinecap="round"
              />
            </Svg>
          </Pressable>
        )}
        {state === "paused" && (
          <Pressable
            accessibilityRole="button"
            onPress={() => update("live")}
            style={({ pressed }) => [s.primary, pressed && s.pressed]}
          >
            <Text style={s.primaryText}>Retomar</Text>
          </Pressable>
        )}
        {active ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setDialog("finish")}
            style={({ pressed }) => [
              state === "paused" ? s.secondary : s.primary,
              pressed && s.pressed,
            ]}
          >
            <Text style={state === "paused" ? s.secondaryText : s.primaryText}>
              Terminar
            </Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={state === "saved" ? showActivity : () => update("live")}
            style={({ pressed }) => [s.primary, pressed && s.pressed]}
          >
            <Text style={s.primaryText}>
              {state === "saved"
                ? "Ver descida de exemplo"
                : "Iniciar demonstração"}
            </Text>
          </Pressable>
        )}
      </View>
      <Modal
        visible={dialog !== null}
        transparent
        animationType="none"
        onRequestClose={() => setDialog(null)}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <View
          style={[s.overlay, { paddingBottom: Math.max(bottomInset + 14, 22) }]}
        >
          <View accessibilityViewIsModal style={s.sheet}>
            <View style={s.handle} />
            <Text accessibilityRole="header" style={s.sheetTitle}>
              {dialog === "pause" ? "Pausar atividade?" : "Terminar atividade?"}
            </Text>
            <Text style={s.sheetBody}>
              {dialog === "pause"
                ? "Podes retomar a demonstração quando quiseres."
                : "A sessão de demonstração termina e podes abrir a descida de exemplo."}
            </Text>
            <View style={s.controls}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setDialog(null)}
                style={({ pressed }) => [s.secondary, pressed && s.pressed]}
              >
                <Text style={s.secondaryText}>Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={confirm}
                style={({ pressed }) => [s.primary, pressed && s.pressed]}
              >
                <Text style={s.primaryText}>
                  {dialog === "pause" ? "Pausar" : "Terminar"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  layoutCompact: { gap: 10 },
  gaugeCompact: { height: 172, paddingTop: 10 },
  speedCompact: { fontSize: 58, lineHeight: 65 },
  layout: { gap: 12 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  title: { color: ink, fontSize: 32, fontWeight: "800", letterSpacing: -0.85 },
  demo: { color: muted, fontSize: 10, fontWeight: "700", letterSpacing: 1.3 },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 18,
    backgroundColor: panels,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  liveBadge: { backgroundColor: "#342520" },
  badgeText: { color: ink, fontWeight: "700", fontSize: 12 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#839393" },
  liveDot: { backgroundColor: coral },
  gps: { color: "#bbddca", fontSize: 12, fontWeight: "700" },
  gauge: {
    height: 216,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 13,
  },
  speed: {
    fontSize: 69,
    color: ink,
    fontWeight: "800",
    lineHeight: 76,
    fontVariant: ["tabular-nums"],
    letterSpacing: -2,
  },
  unit: { fontSize: 17, color: muted, fontWeight: "600" },
  metrics: {
    flexDirection: "row",
    alignItems: "stretch",
    marginTop: -12,
    marginBottom: 4,
  },
  metric: { flex: 1, alignItems: "center", paddingVertical: 6, gap: 3 },
  divide: { backgroundColor: "#30383b", width: 1, marginVertical: 6 },
  value: {
    fontSize: 26,
    fontWeight: "800",
    color: ink,
    fontVariant: ["tabular-nums"],
  },
  valueUnit: { fontWeight: "700", fontSize: 16 },
  caption: { fontSize: 12, color: muted },
  controls: { flexDirection: "row", gap: 9 },
  pause: {
    width: 54,
    minHeight: 52,
    borderWidth: 1,
    borderColor: "#637074",
    backgroundColor: panels,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    flex: 1,
    minHeight: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: coral,
    paddingHorizontal: 11,
  },
  primaryText: {
    color: "#170f0c",
    fontWeight: "800",
    fontSize: 14,
    textAlign: "center",
  },
  secondary: {
    flex: 1,
    minHeight: 52,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2b3437",
    paddingHorizontal: 11,
  },
  secondaryText: {
    color: ink,
    fontWeight: "700",
    fontSize: 14,
    textAlign: "center",
  },
  pressed: { opacity: 0.76 },
  overlay: {
    flex: 1,
    backgroundColor: "#000a",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingHorizontal: 14,
  },
  sheet: {
    width: "100%",
    maxWidth: 420,
    padding: 19,
    gap: 12,
    borderRadius: 25,
    backgroundColor: panels,
    borderWidth: 1,
    borderColor: "#3b484b",
  },
  handle: {
    height: 3,
    width: 28,
    borderRadius: 2,
    alignSelf: "center",
    backgroundColor: "#6a7779",
  },
  sheetTitle: { color: ink, fontSize: 23, fontWeight: "800" },
  sheetBody: { color: muted, fontSize: 14, lineHeight: 20 },
});
