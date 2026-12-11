import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { defaultSetup, type BikeSetup } from "../state/setup";
import { addBike } from "../state/garage";
import { BigButton, Pill } from "../ui/Design";
import { Ico, ModalTop, T } from "../ui/Kit";
import { useTopInset } from "../ui/Screen";
import { SetupFields } from "../ui/SetupFields";

/** Pontos do passo atual: o ativo estica. */
function Dots({ step }: { step: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }} accessibilityLabel={`Passo ${Math.min(2, step + 1)} de 2`}>
      {[0, 1].map((i) => (
        <Dot key={i} on={i <= step} wide={i === Math.min(1, step)} />
      ))}
    </View>
  );
}
function Dot({ on, wide }: { on: boolean; wide: boolean }) {
  const w = useSharedValue(wide ? 22 : 6);
  useEffect(() => {
    w.value = withTiming(wide ? 22 : 6, { duration: 460, easing: designEase });
  }, [wide, w]);
  const st = useAnimatedStyle(() => ({ width: w.value }));
  return <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: on ? color.text : "#2B352E" }, st]} />;
}

const kinds = ["Downhill", "Enduro", "Trail"] as const;
const wheels = ['29"', 'Mullet 29/27,5"', '27,5"'] as const;

/**
 * Adicionar uma bike, sem foto: 1) nome, modelo, tipo e rodas; 2) o setup (pneus e suspensão).
 * No fim fica guardada na garagem do telemóvel.
 */
export function AddBikeScreen() {
  const { pop } = useNav();
  const top = useTopInset();
  const [s, setS] = useState(0);
  const [name, setName] = useState("");
  const [model, setModel] = useState("");
  const [kind, setKind] = useState(0);
  const [wheel, setWheel] = useState(1);
  const [setup, setSetup] = useState<BikeSetup>(defaultSetup);

  const finish = () => {
    addBike({ name, model: model.trim(), kind: kinds[kind], wheel: wheels[wheel], setup });
    setS(2);
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, overflow: "hidden" }}>

      {s === 0 && (
        <Animated.View key="s0" exiting={FadeOut.duration(150)} style={[StyleSheet.absoluteFill, styles.page, { paddingTop: top + 76 }]}>
          <Animated.View entering={rise(0)}>
            <T s={30} w="800" ls={-0.03} lh={34}>Nova bike</T>
            <T s={15} lh={22} c={color.support} style={{ marginTop: 6 }}>O essencial para a guardar e afinar.</T>
          </Animated.View>
          <Animated.View entering={rise(1)} style={{ gap: 6, marginTop: 28 }}>
            <T s={13} w="600" c={color.text2}>Nome</T>
            <TextInput value={name} onChangeText={setName} placeholder="Ex.: A Preta" placeholderTextColor="#4A554D" accessibilityLabel="Nome da bike" style={styles.input} selectionColor={color.accent} />
          </Animated.View>
          <Animated.View entering={rise(2)} style={{ gap: 6, marginTop: 22 }}>
            <T s={13} w="600" c={color.text2}>Marca e modelo</T>
            <TextInput value={model} onChangeText={setModel} placeholder="Ex.: Santa Cruz V10" placeholderTextColor="#4A554D" accessibilityLabel="Marca e modelo" style={styles.inputSmall} selectionColor={color.accent} />
          </Animated.View>
          <Animated.View entering={rise(3)} style={{ marginTop: 24, gap: 10 }}>
            <T s={13} w="600" c={color.text2}>Tipo</T>
            <View style={styles.pills}>
              {kinds.map((n, i) => (
                <Pill key={n} label={n} on={kind === i} onPress={() => setKind(i)} />
              ))}
            </View>
            <T s={13} w="600" c={color.text2} style={{ marginTop: 8 }}>Rodas</T>
            <View style={styles.pills}>
              {wheels.map((n, i) => (
                <Pill key={n} label={n} on={wheel === i} onPress={() => setWheel(i)} />
              ))}
            </View>
          </Animated.View>
          <View style={{ flex: 1 }} />
          <Animated.View entering={rise(4)}>
            <BigButton label="Continuar para o setup" height={58} onPress={() => setS(1)} />
          </Animated.View>
        </Animated.View>
      )}

      {s === 1 && (
        <Animated.View key="s1" entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)} style={StyleSheet.absoluteFill}>
          <ScrollView contentContainerStyle={{ paddingTop: top + 76, paddingHorizontal: 16, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
            <T s={30} w="800" ls={-0.03} lh={34}>Setup</T>
            <T s={15} lh={22} c={color.support} style={{ marginTop: 6 }}>
              Pressões e suspensão {name ? `de ${name}` : "da tua bike"}. Podes mudar depois na garagem.
            </T>
            <SetupFields value={setup} onChange={setSetup} />
          </ScrollView>
          <View style={styles.footer}>
            <BigButton label="Guardar na garagem" height={58} onPress={finish} />
          </View>
        </Animated.View>
      )}

      {s === 2 && (
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 24 }]}>
          <Animated.View entering={ZoomIn.duration(350).easing(designEase)} style={styles.ok}>
            <Ico n="check" size={28} c={color.onAccent} sw={3} />
          </Animated.View>
          <Animated.View entering={rise(0, 200)}>
            <T s={22} w="700" center>{name || "A bike"} está na garagem</T>
          </Animated.View>
          <Animated.View entering={rise(0, 260)}>
            <T s={14} num c={color.text2} center>
              {[model || null, kinds[kind], wheels[wheel], `${setup.frontPsi}/${setup.rearPsi} psi`].filter(Boolean).join(" · ")}
            </T>
          </Animated.View>
          <Animated.View entering={rise(0, 320)}>
            <T s={15} w="600" c={color.accent} style={{ padding: 10 }} onPress={pop}>
              Feito
            </T>
          </Animated.View>
        </View>
      )}
      <ModalTop demo={false} middle={s < 2 ? <Dots step={s} /> : undefined} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 16, paddingBottom: 44 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  input: { height: 50, borderBottomWidth: 2, borderBottomColor: color.accent, color: color.text, fontSize: 26, fontFamily: "Inter_800ExtraBold_Italic", padding: 0, outlineStyle: "none" } as object,
  inputSmall: { height: 44, borderBottomWidth: 1, borderBottomColor: color.hairline, color: color.text, fontSize: 18, fontFamily: "Inter_600SemiBold", padding: 0, outlineStyle: "none" } as object,
  footer: { position: "absolute", left: 16, right: 16, bottom: 34 },
  ok: { width: 64, height: 64, borderRadius: 32, backgroundColor: color.accent, alignItems: "center", justifyContent: "center" },
});
