import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { haptic } from "../theme/haptics";
import { color } from "../theme/tokens";
import { rateUnit, type BikeSetup, type Spring } from "../state/setup";
import { Seg } from "./Design";
import { Ico, T } from "./Kit";
import { Tap } from "./Tap";

/*
 * Campos do setup de uma bike: pneus, forqueta e amortecedor.
 * Cada linha tem − e + ; o número fica amarelo quando mudou e mostra o valor antigo por baixo.
 */

type Key = Exclude<keyof BikeSetup, "forkSpring" | "shockSpring">;
type Row = { key: Key; label: string; unit: string; min: number; max: number; step: number; hint?: string };

function rows(s: BikeSetup) {
  return {
    tyres: [
      { key: "frontPsi", label: "Frente", unit: "psi", min: 10, max: 45, step: 1, hint: "Seguro entre 15 e 35" },
      { key: "rearPsi", label: "Trás", unit: "psi", min: 10, max: 45, step: 1, hint: "Seguro entre 15 e 40" },
    ] as Row[],
    fork: [
      s.forkSpring === "ar"
        ? { key: "forkRate", label: "Pressão do ar", unit: "psi", min: 40, max: 160, step: 1 }
        : { key: "forkRate", label: "Mola", unit: "N/mm", min: 3, max: 9, step: 0.5 },
      { key: "forkSag", label: "SAG", unit: "%", min: 10, max: 35, step: 1 },
      { key: "forkRebound", label: "Rebound", unit: "cliques", min: 0, max: 20, step: 1, hint: "A contar do fechado" },
      { key: "forkComp", label: "Compressão", unit: "cliques", min: 0, max: 20, step: 1 },
    ] as Row[],
    shock: [
      s.shockSpring === "ar"
        ? { key: "shockRate", label: "Pressão do ar", unit: "psi", min: 100, max: 350, step: 5 }
        : { key: "shockRate", label: "Mola", unit: "lb/in", min: 250, max: 700, step: 25 },
      { key: "shockSag", label: "SAG", unit: "%", min: 20, max: 40, step: 1 },
      { key: "shockRebound", label: "Rebound", unit: "cliques", min: 0, max: 20, step: 1 },
      { key: "shockComp", label: "Compressão", unit: "cliques", min: 0, max: 20, step: 1 },
    ] as Row[],
  };
}

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ","));

function Step({ icon, onPress, disabled, label }: { icon: "plus" | "minus"; onPress: () => void; disabled: boolean; label: string }) {
  return (
    <Tap onPress={onPress} disabled={disabled} feedback="none" scaleTo={0.86} hitSlop={6} accessibilityLabel={label} style={[styles.step, disabled && { opacity: 0.35 }]}>
      {icon === "plus" ? <Ico n="plus" size={16} /> : <View style={styles.minus} />}
    </Tap>
  );
}

function Line({ r, value, before, onChange, first }: { r: Row; value: number; before?: number; onChange: (v: number) => void; first: boolean }) {
  const changed = before !== undefined && value !== before;
  const set = (v: number) => {
    const next = Math.round(Math.max(r.min, Math.min(r.max, v)) * 10) / 10;
    if (next === value) haptic.warning();
    else haptic.select();
    onChange(next);
  };
  return (
    <View style={[styles.line, !first && styles.sep]} accessibilityRole="adjustable" accessibilityLabel={`${r.label}, ${fmt(value)} ${r.unit}`}>
      <View style={{ flex: 1, gap: 2 }}>
        <T s={16} w="600">{r.label}</T>
        <T s={12} num c={color.text2}>{changed ? `Antes: ${fmt(before!)} ${r.unit}` : r.hint ?? `${fmt(r.min)}–${fmt(r.max)} ${r.unit}`}</T>
      </View>
      <Step icon="minus" label={`Diminuir ${r.label}`} disabled={value <= r.min} onPress={() => set(value - r.step)} />
      <View style={styles.value}>
        <T s={22} w="800" num ls={-0.03} c={changed ? color.accent : color.text}>{fmt(value)}</T>
        <T s={11} c={color.text2}>{r.unit === "cliques" ? "cliques" : r.unit}</T>
      </View>
      <Step icon="plus" label={`Aumentar ${r.label}`} disabled={value >= r.max} onPress={() => set(value + r.step)} />
    </View>
  );
}

/** Troca entre ar e mola; ao trocar, o número volta a um valor típico dessa opção. */
function SpringSeg({ part, value, onChange }: { part: "fork" | "shock"; value: Spring; onChange: (s: Spring, rate: number) => void }) {
  const typical = { fork: { ar: 90, mola: 5.5 }, shock: { ar: 200, mola: 450 } } as const;
  return (
    <Seg
      value={value}
      bg={color.surface}
      style={{ marginTop: 10, marginBottom: 4 }}
      onChange={(s) => onChange(s, typical[part][s])}
      options={[
        { value: "ar", label: "Ar" },
        { value: "mola", label: "Mola" },
      ]}
    />
  );
}

export function SetupFields({ value, before, onChange }: { value: BikeSetup; before?: BikeSetup; onChange: (s: BikeSetup) => void }) {
  const r = rows(value);
  const set = (k: Key) => (v: number) => onChange({ ...value, [k]: v });
  const group = (title: string, list: Row[], extra?: React.ReactNode, note?: string) => (
    <Animated.View entering={FadeIn.duration(300)} style={{ marginTop: 26 }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
        <T s={20} w="700" ls={-0.02}>{title}</T>
        {note && <T s={13} num c={color.text2}>{note}</T>}
      </View>
      {extra}
      {list.map((row, i) => (
        <Line key={row.key + row.unit} r={row} value={value[row.key]} before={before?.[row.key]} onChange={set(row.key)} first={i === 0} />
      ))}
    </Animated.View>
  );
  return (
    <View>
      {group("Pneus", r.tyres)}
      {group(
        "Forqueta",
        r.fork,
        <SpringSeg part="fork" value={value.forkSpring} onChange={(s, rate) => onChange({ ...value, forkSpring: s, forkRate: rate })} />,
        rateUnit("fork", value.forkSpring) === "psi" ? "suspensão a ar" : "suspensão de mola",
      )}
      {group(
        "Amortecedor",
        r.shock,
        <SpringSeg part="shock" value={value.shockSpring} onChange={(s, rate) => onChange({ ...value, shockSpring: s, shockRate: rate })} />,
        rateUnit("shock", value.shockSpring) === "psi" ? "suspensão a ar" : "suspensão de mola",
      )}
    </View>
  );
}

/** Quantos valores mudaram entre dois setups. */
export function changes(a: BikeSetup, b: BikeSetup) {
  return (Object.keys(a) as (keyof BikeSetup)[]).filter((k) => a[k] !== b[k]).length;
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 },
  sep: { borderTopWidth: 1, borderTopColor: color.hairline },
  step: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.surface2, alignItems: "center", justifyContent: "center" },
  minus: { width: 12, height: 2, borderRadius: 1, backgroundColor: color.text },
  value: { minWidth: 62, alignItems: "center" },
});
