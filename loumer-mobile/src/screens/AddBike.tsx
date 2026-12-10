import { useEffect, useRef, useState } from "react";
import { Image, StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeOut, ZoomIn, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { BigButton, Pill } from "../ui/Design";
import { Flick, ScanLine, Sweep } from "../ui/Fx";
import { Ico, ModalTop, T } from "../ui/Kit";
import { fillImg } from "../ui/Kit";
import { useTopInset } from "../ui/Screen";

const APath = Animated.createAnimatedComponent(Path);

/** Pontos do passo atual: o ativo estica. */
function Dots({ step }: { step: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }} accessibilityLabel={`Passo ${Math.min(4, step + 1)} de 4`}>
      {[0, 1, 2, 3].map((i) => (
        <Dot key={i} on={i <= Math.min(3, step)} wide={i === Math.min(3, step)} />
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

/** Contorno da bike a desenhar-se enquanto recorta. */
function Outline({ width }: { width: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 2200, easing: designEase });
  }, [p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: 900 * (1 - p.value) }));
  return (
    <Svg width={width + 2} height={((width + 2) * 180) / 300} viewBox="0 0 300 180" fill="none" style={{ position: "absolute", left: -3, top: 211 }}>
      <APath
        d="M20 122a46 46 0 1 0 92 0a46 46 0 1 0 -92 0M190 122a46 46 0 1 0 92 0a46 46 0 1 0 -92 0M104 70L118 52L196 40L206 54L142 120ZM84 30h30M184 18h36"
        stroke={color.accent}
        strokeWidth={1.5}
        strokeDasharray="900 900"
        animatedProps={props}
      />
    </Svg>
  );
}

export function AddBikeScreen() {
  const { pop, push } = useNav();
  const { width } = useWindowDimensions();
  const top = useTopInset();
  const [s, setS] = useState(0);
  const [p, setP] = useState(0);
  const [type, setType] = useState(1);
  const [shot, setShot] = useState(0);
  const [name, setName] = useState("Bisonte");
  const flash = useSharedValue(0);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const flashSt = useAnimatedStyle(() => ({ opacity: flash.value }));
  const dim = useAnimatedStyle(() => ({ opacity: withTiming(s >= 2 ? 0 : s === 1 ? 1 - 0.8 * p : 1, { duration: s >= 2 ? 900 : 100 }), transform: [{ translateX: withTiming(shot % 2 ? -14 : 0, { duration: 500, easing: designEase }) }] }));

  const scan = () => {
    setS(1);
    const t0 = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - t0) / 2400);
      setP(k);
      if (k < 1) raf.current = requestAnimationFrame(step);
      else setS(2);
    };
    raf.current = requestAnimationFrame(step);
  };
  const H = 560;
  const bottomTop = top + 476;
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ position: "absolute", left: 0, right: 0, top: 0, height: H, overflow: "hidden", backgroundColor: "#050605" }}>
        <Animated.View style={[{ position: "absolute", left: -10, top: 200, width: width + 20, height: ((width + 20) * 275) / 410 }, dim]}>
          <Image source={require("../../assets/design/bike-foto.jpg")} style={fillImg} resizeMode="cover" accessibilityLabel="A foto que tiraste da bike na garagem" />
          {s >= 1 && <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(40,40,40,0.55)" }]} />}
          <LinearGradient colors={[color.bg, "rgba(5,6,5,0)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 44 }} />
          <LinearGradient colors={["rgba(5,6,5,0)", color.bg]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 40 }} />
        </Animated.View>
        {s >= 2 && (
          <Animated.View entering={FadeIn.duration(1000)} style={StyleSheet.absoluteFill}>
            <Flick style={{ position: "absolute", left: 0, top: 200, width, height: (width * 262) / 390 }}>
              <Image source={require("../../assets/design/bike-garagem.jpg")} style={fillImg} resizeMode="cover" accessibilityLabel="A tua bike no estúdio" />
            </Flick>
            <Sweep width={width} delay={1200} />
          </Animated.View>
        )}
        {s === 1 && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <ScanLine height={H} />
            <Outline width={width} />
          </View>
        )}
        <LinearGradient colors={["rgba(11,15,12,0)", color.bg]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 120 }} />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color.text }, flashSt]} />
      </View>
      <ModalTop middle={<Dots step={s} />} />

      <View style={{ position: "absolute", left: 16, right: 16, top: bottomTop, bottom: 44 }}>
        {s === 0 && (
          <Animated.View key="s0" exiting={FadeOut.duration(150)} style={{ flex: 1 }}>
            <Animated.View entering={rise(0)}>
              <T s={30} w="800" ls={-0.03} lh={34}>De lado, inteira, com luz.</T>
            </Animated.View>
            <Animated.View entering={rise(1)}>
              <T s={15} lh={22} c={color.support} style={{ marginTop: 8 }}>O recorte é feito no telemóvel. A foto não sai daqui.</T>
            </Animated.View>
            <View style={{ flex: 1 }} />
            <Animated.View entering={rise(2)} style={{ flexDirection: "row", gap: 10 }}>
              <BigButton
                label="Outra"
                kind="secondary"
                height={58}
                style={{ flex: 1 }}
                onPress={() => {
                  setShot(shot + 1);
                  flash.value = 1;
                  flash.value = withTiming(0, { duration: 260, easing: designEase });
                }}
              />
              <BigButton label="Usar esta foto" height={58} style={{ flex: 2 }} onPress={scan} />
            </Animated.View>
          </Animated.View>
        )}
        {s === 1 && (
          <Animated.View key="s1" entering={FadeIn.duration(250)} exiting={FadeOut.duration(150)}>
            <T s={30} w="800" ls={-0.03}>A recortar a bike…</T>
            <Animated.View key={p < 0.35 ? 0 : p < 0.75 ? 1 : 2} entering={FadeIn.duration(250)}>
              <T s={15} num c={color.support} style={{ marginTop: 8 }}>{p < 0.35 ? "A encontrar a bike na foto" : p < 0.75 ? "A separar rodas e quadro do fundo" : "A acender as luzes"}</T>
            </Animated.View>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: color.hairline, marginTop: 22, overflow: "hidden" }}>
              <View style={{ width: `${Math.round(p * 100)}%`, height: 4, borderRadius: 2, backgroundColor: color.accent }} />
            </View>
          </Animated.View>
        )}
        {s === 2 && (
          <Animated.View key="s2" exiting={FadeOut.duration(150)} style={{ flex: 1 }}>
            <Animated.View entering={rise(0, 1200)}>
              <T s={30} w="800" ls={-0.03}>Assim fica na garagem.</T>
            </Animated.View>
            <Animated.View entering={rise(1, 1220)}>
              <T s={15} c={color.support} style={{ marginTop: 8 }}>Podes trocar a luz depois.</T>
            </Animated.View>
            <View style={{ flex: 1 }} />
            <Animated.View entering={rise(0, 1400)}>
              <BigButton label="Continuar" height={58} onPress={() => setS(3)} />
            </Animated.View>
          </Animated.View>
        )}
        {s === 3 && (
          <Animated.View key="s3" exiting={FadeOut.duration(150)} style={{ flex: 1 }}>
            <Animated.View entering={rise(0)} style={{ gap: 6 }}>
              <T s={13} w="600" c={color.text2}>Nome</T>
              <TextInput value={name} onChangeText={setName} accessibilityLabel="Nome da bike" style={styles.input} selectionColor={color.accent} />
            </Animated.View>
            <Animated.View entering={rise(1)} style={{ flexDirection: "row", gap: 8, marginTop: 18 }}>
              {["Downhill", "Enduro", "Trail"].map((n, i) => (
                <Pill key={n} label={n} on={type === i} onPress={() => setType(i)} />
              ))}
            </Animated.View>
            <View style={{ flex: 1 }} />
            <Animated.View entering={rise(2)}>
              <BigButton label="Guardar na garagem" height={58} onPress={() => setS(4)} />
            </Animated.View>
          </Animated.View>
        )}
        {s === 4 && (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
            <Animated.View entering={ZoomIn.duration(350).easing(designEase)} style={styles.ok}>
              <Ico n="check" size={28} c={color.onAccent} sw={3} />
            </Animated.View>
            <Animated.View entering={rise(0, 200)}>
              <T s={20} w="700">{name || "A bike"} está na garagem</T>
            </Animated.View>
            <Animated.View entering={rise(0, 300)}>
              <T
                s={15}
                w="600"
                c={color.accent}
                style={{ padding: 10 }}
                onPress={() => {
                  pop();
                  setTimeout(() => push({ name: "garage" }), 320);
                }}
              >
                Ver bike
              </T>
            </Animated.View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { height: 50, borderBottomWidth: 2, borderBottomColor: color.accent, color: color.text, fontSize: 26, fontFamily: "Inter_800ExtraBold_Italic", padding: 0, outlineStyle: "none" } as object,
  ok: { width: 64, height: 64, borderRadius: 32, backgroundColor: color.accent, alignItems: "center", justifyContent: "center" },
});
