import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { clock, num, tracks } from "../data/demo";
import { useNav } from "../nav/nav";
import { rise } from "../theme/motion";
import { timeColor } from "../theme/sectors";
import { color } from "../theme/tokens";
import { BikePhoto, type BikeShade } from "../ui/BikePhoto";
import { Page, Round, T } from "../ui/Kit";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { removeBike, useGarage } from "../state/garage";
import { rideDetails } from "../state/rideDetails";
import { useMyRides } from "../state/myRides";
import { rateUnit, useSetup } from "../state/setup";



/** Garagem vazia: ainda não criaste nenhuma bike. */
function EmptyGarage() {
  const { push } = useNav();
  return (
    <Page backBg="transparent">
      <View style={{ paddingHorizontal: 16, paddingTop: 30, alignItems: "center", gap: 10 }}>
        <T s={28} w="800" ls={-0.03} center>A garagem está vazia</T>
        <T s={15} lh={22} c={color.support} center>Adiciona a tua bike com as pressões e a suspensão. Fica guardada no telemóvel e vai contigo nas gravações.</T>
        <Tap onPress={() => push({ name: "addBike", modal: true })} scaleTo={0.96} feedback="medium" style={styles.add}>
          <T s={16} w="800" c={color.onAccent}>Adicionar bike</T>
        </Tap>
      </View>
    </Page>
  );
}

export function GarageScreen({ id }: { id?: string }) {
  const { push, pop } = useNav();
  const top = useTopInset();
  const all = useGarage();
  const mine = useMyRides();
  const bike = all.find((b) => b.id === id) ?? all[0];
  const setup = useSetup(bike?.id ?? "");
  const [shade, setShade] = useState<BikeShade>("preta");
  const [sure, setSure] = useState(false);
  if (!bike) return <EmptyGarage />;
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace(".", ","));
  const withBike = mine.filter((r) => rideDetails(r.id).bikeId === bike.id);
  const km = withBike.reduce((a, r) => a + r.distanceM, 0) / 1000;
  const runs = withBike.flatMap((r) => r.runs.filter((x) => !x.manual));
  const best = runs.length ? runs.reduce((a, b) => (b.time < a.time ? b : a)) : null;
  const stats: [string, string][] = [
    [num(km), "km gravados"],
    [String(withBike.filter((r) => r.mode === "descida").length), "descidas"],
    [best ? clock(best.time, true) : "—", best ? `melhor · ${tracks.find((t) => t.id === best.trackId)?.name ?? ""}` : "melhor tempo"],
  ];
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Page back={false} padTop={false}>
        <BikePhoto shade={shade} top={top} />
        <View style={{ paddingHorizontal: 16, marginTop: -6 }}>
          <Animated.View entering={rise(0, 900)} style={{ flexDirection: "row", alignItems: "center" }}>
            <T s={40} w="800" italic ls={-0.04} lh={44} style={{ flex: 1 }} numberOfLines={1}>{bike.name}</T>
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
            <T s={15} num c={color.support} style={{ marginTop: 4 }}>{[bike.model || null, bike.kind, bike.wheel].filter(Boolean).join(" · ")}</T>
          </Animated.View>
          <Animated.View entering={rise(3, 1200)} style={{ flexDirection: "row", gap: 12, marginTop: 22 }}>
            {stats.map(([v, l]) => (
              <View key={l} style={{ flex: 1, gap: 2 }}>
                <T s={24} w="800" ls={-0.03} num>{v}</T>
                <T s={12} c={color.text2} numberOfLines={2}>{l}</T>
              </View>
            ))}
          </Animated.View>

          {/* Setup: pressões e suspensão. Toca para mudar. */}
          <Animated.View entering={rise(4, 1200)}>
            <View style={styles.setupHead}>
              <T s={20} w="700" ls={-0.02}>Setup</T>
              <Tap onPress={() => push({ name: "setup", id: bike.id })} hitSlop={12} scaleTo={0.94} accessibilityLabel="Editar setup">
                <T s={14} w="600" c={color.accent}>Editar</T>
              </Tap>
            </View>
            <Tap onPress={() => push({ name: "setup", id: bike.id })} scaleTo={0.99}>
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

          <Animated.View entering={rise(0, 1500)}>
            <Tap
              onPress={() => {
                if (!sure) return setSure(true);
                removeBike(bike.id);
                pop();
              }}
              scaleTo={0.97}
              feedback="medium"
              style={styles.remove}
            >
              <T s={15} w="600" c={sure ? timeColor.slow : color.text2}>{sure ? "Toca outra vez para apagar" : "Apagar bike"}</T>
            </Tap>
            <T s={12} lh={17} c={color.text2} style={{ marginTop: 18 }}>Foto de demonstração da marca, só para o protótipo. Antes de lançar, trocar por fotos nossas ou com licença.</T>
          </Animated.View>
        </View>
      </Page>
      <View pointerEvents="box-none" style={[styles.top, { top: top + 10 }]}>
        <Round n="back" label="Voltar" iconSize={20} onPress={pop} />
        <Round n="share" label="Partilhar" onPress={() => push({ name: "share", id: "bike", modal: true })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  add: { marginTop: 18, height: 52, paddingHorizontal: 26, borderRadius: 26, backgroundColor: color.accent, justifyContent: "center" },
  remove: { marginTop: 34, height: 50, borderRadius: 25, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
  top: { position: "absolute", left: 12, right: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  swRing: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  sw: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: "rgba(238,240,232,0.2)" },
  spec: { flexDirection: "row", paddingVertical: 12 },
  setupHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 34, marginBottom: 4 },
});
