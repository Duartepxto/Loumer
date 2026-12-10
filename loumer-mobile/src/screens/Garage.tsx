import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { BikePhoto, type BikeShade } from "../ui/BikePhoto";
import { GrowBar } from "../ui/Fx";
import { Demo, Ico, Page, Round, T } from "../ui/Kit";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { rateUnit, useSetup } from "../state/setup";


type Part = { id: string; name: string; meta: string; used: number; max: number; unit: "h" | "%" | "km" };
type Bike = { name: string; shade: BikeShade; sub: string; stats: [string, string][]; parts: Part[]; specs: [string, string][] };

/** As bikes da garagem (dados de demonstração). O Perfil abre cada uma pelo id. */
const bikes: Record<string, Bike> = {
  bisonte: {
    name: "Bisonte",
    shade: "verde",
    sub: 'Santa Cruz V10 · Downhill · 29" / 27,5" · mola',
    stats: [["1 214", "km"], ["312", "descidas"], ["3:38,5", "melhor · Linha do Vale"]],
    parts: [
      { id: "fork", name: "Forqueta", meta: "revisão a cada 50 h", used: 44, max: 50, unit: "h" },
      { id: "shock", name: "Amortecedor", meta: "revisão a cada 50 h", used: 31, max: 50, unit: "h" },
      { id: "pads", name: "Pastilhas", meta: "à frente · trocadas há 3 semanas", used: 30, max: 100, unit: "%" },
      { id: "chain", name: "Corrente", meta: "trocar aos 1 500 km", used: 1214, max: 1500, unit: "km" },
      { id: "tyre", name: "Pneu da frente", meta: "desgaste estimado pelas descidas", used: 60, max: 100, unit: "%" },
    ],
    specs: [
      ["Quadro", "Carbono · VPP"],
      ["Forqueta", "RockShox BoXXer · 200 mm"],
      ["Amortecedor", "RockShox Vivid · mola"],
      ["Transmissão", "SRAM GX DH · 7 velocidades"],
      ["Pneus", "Assegai à frente · Minion DHR II atrás"],
      ["Rodas", '29" à frente · 27,5" atrás'],
    ],
  },
  lince: {
    name: "Lince",
    shade: "preta",
    sub: 'Santa Cruz V10 · Downhill · 27,5" · ar',
    stats: [["486", "km"], ["141", "descidas"], ["2:44,9", "melhor · Pedra Solta"]],
    parts: [
      { id: "fork", name: "Forqueta", meta: "revisão a cada 50 h", used: 18, max: 50, unit: "h" },
      { id: "shock", name: "Amortecedor", meta: "revisão a cada 50 h", used: 18, max: 50, unit: "h" },
      { id: "pads", name: "Pastilhas", meta: "à frente · trocadas há 2 meses", used: 88, max: 100, unit: "%" },
      { id: "chain", name: "Corrente", meta: "trocar aos 1 500 km", used: 486, max: 1500, unit: "km" },
      { id: "tyre", name: "Pneu de trás", meta: "desgaste estimado pelas descidas", used: 35, max: 100, unit: "%" },
    ],
    specs: [
      ["Quadro", "Carbono · VPP"],
      ["Forqueta", "Fox 40 · 200 mm"],
      ["Amortecedor", "Fox Float X2 · ar"],
      ["Transmissão", "Shimano Saint · 7 velocidades"],
      ["Pneus", "Assegai à frente e atrás"],
      ["Rodas", '27,5" à frente e atrás'],
    ],
  },
};

export function GarageScreen({ id }: { id?: string }) {
  const { push, pop } = useNav();
  const top = useTopInset();
  const bikeId = id && bikes[id] ? id : "bisonte";
  const bike = bikes[bikeId];
  const setup = useSetup(bikeId);
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ","));
  const { parts, specs } = bike;
  const [shade, setShade] = useState<BikeShade>(bike.shade);
  const [done, setDone] = useState<Record<string, boolean>>({});
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Page back={false} padTop={false}>
        <BikePhoto shade={shade} top={top} />
        <View style={{ paddingHorizontal: 16, marginTop: -6 }}>
          <Animated.View entering={rise(0, 900)} style={{ flexDirection: "row", alignItems: "center" }}>
            <T s={40} w="800" italic ls={-0.04} lh={44} style={{ flex: 1 }}>{bike.name}</T>
            {/* Cor da foto: troca com um desvanecer. */}
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(["verde", "preta"] as const).map((k) => (
                <Tap key={k} onPress={() => setShade(k)} scaleTo={0.86} accessibilityLabel={`Cor ${k}`} accessibilityState={{ selected: shade === k }} style={[styles.swRing, shade === k && { borderColor: color.text }]}>
                  <View style={[styles.sw, { backgroundColor: k === "verde" ? "#4D5B26" : "#151617" }]} />
                </Tap>
              ))}
            </View>
          </Animated.View>
          <Animated.View entering={rise(1, 1200)}>
            <T s={15} num c={color.support} style={{ marginTop: 4 }}>{bike.sub}</T>
          </Animated.View>
          <Animated.View entering={rise(3, 1200)} style={{ flexDirection: "row", gap: 12, marginTop: 22 }}>
            {bike.stats.map(([v, l]) => (
              <View key={l} style={{ flex: 1, gap: 2 }}>
                <T s={24} w="800" ls={-0.03} num>{v}</T>
                <T s={12} c={color.text2}>{l}</T>
              </View>
            ))}
          </Animated.View>

          {/* Setup: pressões e suspensão. Toca para mudar. */}
          <Animated.View entering={rise(4, 1200)}>
            <View style={styles.setupHead}>
              <T s={20} w="700" ls={-0.02}>Setup</T>
              <Tap onPress={() => push({ name: "setup", id: bikeId })} hitSlop={12} scaleTo={0.94} accessibilityLabel="Editar setup">
                <T s={14} w="600" c={color.accent}>Editar</T>
              </Tap>
            </View>
            <Tap onPress={() => push({ name: "setup", id: bikeId })} scaleTo={0.99}>
              {[
                ["Pneus", `${setup.frontPsi} psi frente · ${setup.rearPsi} psi trás`],
                ["Forqueta", `${fmt(setup.forkRate)} ${rateUnit("fork", setup.forkSpring)} · SAG ${setup.forkSag} %`],
                ["Amortecedor", `${fmt(setup.shockRate)} ${rateUnit("shock", setup.shockSpring)} · SAG ${setup.shockSag} %`],
              ].map(([k, v], i) => (
                <View key={k} style={[styles.spec, i > 0 && { borderTopWidth: 1, borderTopColor: color.hairline }]}>
                  <T s={15} w="500" c={color.text2} style={{ width: "34%" }}>{k}</T>
                  <T s={15} w="600" right num style={{ flex: 1 }}>{v}</T>
                </View>
              ))}
            </Tap>
          </Animated.View>

          <Animated.View entering={rise(4, 1200)}>
            <T s={20} w="700" ls={-0.02} style={{ marginTop: 34, marginBottom: 6 }}>Manutenção</T>
          </Animated.View>
          {parts.map((p, i) => {
            const fresh = !!done[p.id];
            const used = fresh ? 0 : p.used;
            const k = used / p.max;
            let st = "";
            let col: string = color.text2;
            if (p.unit === "h") {
              const left = p.max - used;
              st = left <= 8 ? `revisão em ${left} h` : `faltam ${left} h`;
              if (left <= 8) col = color.accent;
            } else if (p.unit === "%") st = `${Math.round(100 - k * 100)} %`;
            else st = `${p.max - used} km`;
            const due = !fresh && k >= 0.85;
            return (
              <Animated.View key={p.id} entering={rise(i, 1480)} style={styles.part}>
                <View style={styles.partHead}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T s={16} w="600">{p.name}</T>
                    <T s={13} num c={color.text2}>{p.meta}</T>
                  </View>
                  {due ? (
                    <Tap onPress={() => setDone({ ...done, [p.id]: true })} scaleTo={0.94} feedback="medium" style={styles.doneBtn}>
                      <T s={13} w="800" c={color.onAccent}>Feito</T>
                    </Tap>
                  ) : fresh ? (
                    <Animated.View entering={ZoomIn.duration(300).easing(designEase)} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Ico n="check" size={14} c={color.success} sw={2.6} />
                      <T s={13} w="700" c={color.success}>Revista hoje</T>
                    </Animated.View>
                  ) : (
                    <T s={13} w="600" num c={col}>{st}</T>
                  )}
                </View>
                <GrowBar key={fresh ? "f" : "u"} pct={Math.max(2, Math.round(k * 100))} tint={k >= 0.85 ? color.accent : "#58655B"} delay={fresh ? 0 : 1600} />
              </Animated.View>
            );
          })}

          <Animated.View entering={rise(0, 1600)}>
            <T s={20} w="700" ls={-0.02} style={{ marginTop: 34, marginBottom: 4 }}>Especificações</T>
          </Animated.View>
          <Animated.View entering={rise(0, 1640)}>
            {specs.map(([k, v], i) => (
              <View key={k} style={[styles.spec, i < specs.length - 1 && { borderBottomWidth: 1, borderBottomColor: color.hairline }]}>
                <T s={15} w="500" c={color.text2} style={{ width: "40%" }}>{k}</T>
                <T s={15} w="600" right num style={{ flex: 1 }}>{v}</T>
              </View>
            ))}
          </Animated.View>
          <Animated.View entering={rise(0, 1700)}>
            <T s={12} lh={17} c={color.text2} style={{ marginTop: 22 }}>Foto de demonstração da marca, só para o protótipo. Antes de lançar, trocar por fotos nossas ou com licença.</T>
          </Animated.View>
        </View>
      </Page>
      <View pointerEvents="box-none" style={[styles.top, { top: top + 10 }]}>
        <Round n="back" label="Voltar" iconSize={20} onPress={pop} />
        <Demo />
        <Round n="share" label="Partilhar" onPress={() => push({ name: "share", id: "bike", modal: true })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: "absolute", left: 12, right: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  part: { gap: 8, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: color.hairline },
  partHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  doneBtn: { height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: color.accent, justifyContent: "center" },
  swRing: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  sw: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: "rgba(238,240,232,0.2)" },
  spec: { flexDirection: "row", paddingVertical: 12 },
  setupHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 34, marginBottom: 4 },
});
