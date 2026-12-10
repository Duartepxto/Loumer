import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { Bike3D } from "../bike/Bike3D";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Seg } from "../ui/Design";
import { ModalTop, T } from "../ui/Kit";
import { MorphButton, type MorphState } from "../ui/Morph";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { frameKind, frames, palette, setBike, useBike, type BikeConfig, type FrameId } from "../state/bike";

/** Nomes das cores, para quem usa leitor de ecrã. */
const colorName: Record<string, string> = {
  "#16191A": "preto",
  "#F2D13A": "amarelo",
  "#2F5D46": "verde",
  "#2E5BA8": "azul",
  "#E2641E": "laranja",
  "#E9EAE4": "branco",
  "#8A9095": "alumínio",
  "#C8332E": "vermelho",
};

function Swatches({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (c: string) => void }) {
  return (
    <View style={styles.row}>
      <T s={15} w="600" style={{ width: 92 }}>{label}</T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, flex: 1 }}>
        {options.map((c) => {
          const on = c === value;
          return (
            <Tap key={c} onPress={() => onChange(c)} scaleTo={0.86} accessibilityLabel={`${label}: ${colorName[c] ?? c}`} accessibilityState={{ selected: on }} style={[styles.swatchRing, on && { borderColor: color.text }]}>
              <View style={[styles.swatch, { backgroundColor: c }]} />
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

function Section({ title, note, children, i }: { title: string; note?: string; children: React.ReactNode; i: number }) {
  return (
    <Animated.View entering={rise(i, 300)} style={{ marginTop: 26 }}>
      <T s={20} w="700" ls={-0.02}>{title}</T>
      {note && <T s={13} c={color.text2} style={{ marginTop: 2 }}>{note}</T>}
      <View style={{ marginTop: 12 }}>{children}</View>
    </Animated.View>
  );
}

/** Montar a tua bike: o modelo 3D muda logo a cada escolha. */
export function BikeBuilderScreen() {
  const { pop } = useNav();
  const top = useTopInset();
  const saved = useBike();
  const [c, setC] = useState<BikeConfig>(saved);
  const [st, setSt] = useState<MorphState>("idle");
  const kind = frameKind(c.frame);
  const set = (p: Partial<BikeConfig>) => setC((x) => ({ ...x, ...p }));
  const setKind = (k: "enduro" | "dh") => {
    if (k === kind) return;
    const first = frames.find((f) => f.kind === k)!.id;
    set({ frame: first, fork: k === "dh" ? "dual" : "single", shock: k === "dh" ? "coil" : c.shock, front: 29, rear: k === "dh" ? 27.5 : c.rear });
  };
  const mullet = c.front === 29 && c.rear === 27.5;
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ height: top + 330 }}>
        <LinearGradient colors={["#1E2621", "#121713", color.bg]} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
        {/* Foco de luz atrás da bike, para a silhueta destacar mesmo quando é preta. */}
        <Svg pointerEvents="none" width="100%" height={300} style={{ position: "absolute", top: top + 30 }}>
          <Defs>
            <RadialGradient id="spot" cx="50%" cy="55%" rx="55%" ry="45%">
              <Stop offset="0" stopColor="#DCE6DF" stopOpacity={0.16} />
              <Stop offset="1" stopColor="#DCE6DF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#spot)" />
        </Svg>
        <Animated.View entering={FadeIn.duration(700)} style={{ position: "absolute", left: 0, right: 0, top: top + 40, bottom: 0 }}>
          <Bike3D cfg={c} style={{ flex: 1 }} />
        </Animated.View>
        <Animated.View entering={rise(0, 600)} pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 6, alignItems: "center" }}>
          <T s={12} w="600" c={color.text2}>Arrasta para rodar</T>
        </Animated.View>
      </View>
      <ModalTop middle={<T s={15} w="700">Montar a bike</T>} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0, 200)}>
          <Seg value={kind} onChange={setKind} bg={color.surface} options={[{ value: "enduro", label: "Enduro" }, { value: "dh", label: "Downhill" }]} />
        </Animated.View>

        <Section title="Quadro" i={1}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
            {frames
              .filter((f) => f.kind === kind)
              .map((f) => {
                const on = f.id === c.frame;
                return (
                  <Tap key={f.id} onPress={() => set({ frame: f.id as FrameId })} scaleTo={0.96} accessibilityState={{ selected: on }} style={[styles.card, on && { borderColor: color.accent }]}>
                    <T s={15} w="700">{f.name}</T>
                    <T s={12} lh={16} c={color.text2} style={{ marginTop: 4 }}>{f.note}</T>
                    {on && (
                      <Animated.View entering={ZoomIn.duration(240).easing(designEase)} style={styles.tick}>
                        <T s={11} w="800" c={color.onAccent}>✓</T>
                      </Animated.View>
                    )}
                  </Tap>
                );
              })}
          </ScrollView>
        </Section>

        <Section title="Garfo" i={2}>
          <Seg value={c.fork} onChange={(fork) => set({ fork })} bg={color.surface} options={[{ value: "single", label: "Simples · 160 mm" }, { value: "dual", label: "Dupla coroa · 200 mm" }]} />
        </Section>

        <Section title="Amortecedor" note={kind === "dh" ? "Tamanho de downhill (comprido)" : "Tamanho de enduro"} i={3}>
          <Seg value={c.shock} onChange={(shock) => set({ shock })} bg={color.surface} options={[{ value: "coil", label: "Mola" }, { value: "air", label: "Ar" }]} />
        </Section>

        <Section title="Rodas" note={mullet ? "29 à frente e 27,5 atrás: montagem mista (mullet)" : undefined} i={4}>
          <View style={{ gap: 10 }}>
            {(["front", "rear"] as const).map((k) => (
              <View key={k} style={styles.row}>
                <T s={15} w="600" style={{ width: 92 }}>{k === "front" ? "Frente" : "Trás"}</T>
                <Seg value={String(c[k])} onChange={(w) => set({ [k]: w === "29" ? 29 : 27.5 } as Partial<BikeConfig>)} bg={color.surface} style={{ flex: 1 }} options={[{ value: "29", label: '29"' }, { value: "27.5", label: '27,5"' }]} />
              </View>
            ))}
          </View>
        </Section>

        <Section title="Cores" i={5}>
          <View style={{ gap: 14 }}>
            <Swatches label="Quadro" value={c.frameColor} options={palette.frame} onChange={(frameColor) => set({ frameColor })} />
            <Swatches label="Garfo" value={c.forkColor} options={palette.fork} onChange={(forkColor) => set({ forkColor })} />
            <Swatches label={c.shock === "coil" ? "Mola" : "Amortecedor"} value={c.springColor} options={palette.spring} onChange={(springColor) => set({ springColor })} />
            <Swatches label="Aros" value={c.rimColor} options={palette.rim} onChange={(rimColor) => set({ rimColor })} />
          </View>
        </Section>
      </ScrollView>
      <View style={styles.save}>
        <LinearGradient pointerEvents="none" colors={["rgba(11,15,12,0)", color.bg]} style={{ position: "absolute", left: 0, right: 0, top: -30, height: 30 }} />
        <MorphButton
          state={st}
          wide
          height={58}
          busyMs={700}
          labels={{ idle: "Guardar bike", ok: "Guardada" }}
          onPress={() => {
            setSt("busy");
            setTimeout(() => {
              setBike(c);
              setSt("ok");
              setTimeout(pop, 650);
            }, 700);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  card: { width: 168, minHeight: 86, borderRadius: 18, padding: 14, backgroundColor: color.surface, borderWidth: 2, borderColor: "transparent" },
  tick: { position: "absolute", right: 10, top: 10, width: 20, height: 20, borderRadius: 10, backgroundColor: color.accent, alignItems: "center", justifyContent: "center" },
  swatchRing: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: "rgba(238,240,232,0.15)" },
  save: { position: "absolute", left: 16, right: 16, bottom: 30, backgroundColor: color.bg },
});
