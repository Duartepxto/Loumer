import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { Bike3D } from "../bike/Bike3D";
import { useNav } from "../nav/nav";
import { frameKind, useBike } from "../state/bike";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { BigButton } from "../ui/Design";
import { GrowBar } from "../ui/Fx";
import { Demo, Ico, Page, Round, T } from "../ui/Kit";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";


const parts = [
  { id: "fork", name: "Forqueta", meta: "revisão a cada 50 h", used: 44, max: 50, unit: "h" },
  { id: "shock", name: "Amortecedor", meta: "revisão a cada 50 h", used: 31, max: 50, unit: "h" },
  { id: "pads", name: "Pastilhas", meta: "à frente · trocadas há 3 semanas", used: 30, max: 100, unit: "%" },
  { id: "chain", name: "Corrente", meta: "trocar aos 1 500 km", used: 1214, max: 1500, unit: "km" },
  { id: "tyre", name: "Pneu da frente", meta: "desgaste estimado pelas descidas", used: 60, max: 100, unit: "%" },
];
const specs = [
  ["Quadro", "Alumínio · tamanho L"],
  ["Forqueta", "Fox 34 · 140 mm"],
  ["Amortecedor", "RockShox · ar · 130 mm"],
  ["Transmissão", "SRAM NX Eagle · 12 velocidades"],
  ["Pneus", "Magic Mary 29 · Big Betty"],
  ["Rodas", 'Sun Ringlé · 29"'],
  ["Peso", "15,4 kg"],
];

export function GarageScreen() {
  const { push, pop } = useNav();
  const top = useTopInset();
  const bike = useBike();
  const dh = frameKind(bike.frame) === "dh";
  const wheels = bike.front === bike.rear ? `${String(bike.front).replace(".", ",")}"` : `${String(bike.front).replace(".", ",")}" / ${String(bike.rear).replace(".", ",")}"`;
  const sub = `${dh ? "Downhill" : "Enduro"} · ${wheels} · ${bike.fork === "dual" ? "200" : "160"} mm · ${bike.shock === "coil" ? "mola" : "ar"}`;
  const [done, setDone] = useState<Record<string, boolean>>({});
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Page back={false} padTop={false}>
        {/* A bike em 3D, montada por ti, num estúdio escuro. */}
        <View style={{ height: top + 300 }}>
          <LinearGradient colors={["#1E2621", "#121713", color.bg]} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
          <Animated.View entering={FadeIn.duration(800)} style={{ position: "absolute", left: 0, right: 0, top: top + 44, bottom: 0 }}>
            <Bike3D cfg={bike} style={{ flex: 1 }} />
          </Animated.View>
        </View>
        <View style={{ paddingHorizontal: 16, marginTop: -6 }}>
          <Animated.View entering={rise(0, 1200)}>
            <T s={40} w="800" italic ls={-0.04} lh={44}>{bike.name}</T>
          </Animated.View>
          <Animated.View entering={rise(1, 1200)}>
            <T s={15} num c={color.support} style={{ marginTop: 4 }}>{sub}</T>
          </Animated.View>
          <Animated.View entering={rise(2, 1200)}>
            <BigButton label="Personalizar a bike" kind="secondary" height={50} onPress={() => push({ name: "bikeBuilder", modal: true })} style={{ marginTop: 18 }} />
          </Animated.View>
          <Animated.View entering={rise(3, 1200)} style={{ flexDirection: "row", gap: 12, marginTop: 22 }}>
            {[["1 214", "km"], ["312", "descidas"], ["3:38,5", "melhor · Linha do Vale"]].map(([v, l]) => (
              <View key={l} style={{ flex: 1, gap: 2 }}>
                <T s={24} w="800" ls={-0.03} num>{v}</T>
                <T s={12} c={color.text2}>{l}</T>
              </View>
            ))}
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
            <BigButton label="Montar outra bike" kind="secondary" height={54} onPress={() => push({ name: "bikeBuilder", modal: true })} style={{ marginTop: 26 }} />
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
  spec: { flexDirection: "row", paddingVertical: 12 },
});
