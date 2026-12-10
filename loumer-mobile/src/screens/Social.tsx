import { useEffect, useRef, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeOut, SlideInDown, ZoomIn, useAnimatedProps, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { useHideTabBar, useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Logo } from "../ui/Brand";
import { Pill, Seg } from "../ui/Design";
import { Demo, Ico, ModalTop, T, Toast, fillImg } from "../ui/Kit";
import { Lou } from "../ui/Lou";
import { MorphButton, type MorphState } from "../ui/Morph";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";

const floors = [
  { name: "Seco", c: color.success },
  { name: "Húmido", c: color.accent },
  { name: "Lama", c: color.mud },
];
const tags = [
  ["raizes", "Raízes molhadas"],
  ["arvore", "Árvore caída"],
  ["salto", "Salto estragado"],
  ["obras", "Máquinas"],
  ["gente", "Muita gente"],
];

/** Reportar como está a pista: uma folha que sobe por cima do mapa. Envio simulado. */
export function ReportScreen() {
  const { pop } = useNav();
  useHideTabBar(true);
  const [floor, setFloor] = useState(1);
  const [on, setOn] = useState<Record<string, boolean>>({ raizes: true });
  const [sec, setSec] = useState("S3");
  const [photo, setPhoto] = useState(false);
  const [st, setSt] = useState<MorphState>("idle");
  const [wide, setWide] = useState(true);
  const [done, setDone] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const send = () => {
    if (done) return pop();
    if (st !== "idle") return;
    setSt("busy");
    setWide(false);
    timers.current.push(
      setTimeout(() => {
        setSt("ok");
        timers.current.push(
          setTimeout(() => {
            setDone(true);
            setWide(true);
          }, 700),
        );
      }, 1300),
    );
  };
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Image source={require("../../assets/design/curvas-nivel.jpg")} style={fillImg} resizeMode="cover" />
      <Animated.View entering={FadeIn.duration(400)} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(11,15,12,0.55)" }]} />
      <Animated.View entering={SlideInDown.delay(100).duration(550).easing(designEase)} style={styles.sheet}>
        <View style={styles.grab} />
        {!done ? (
          <Animated.View exiting={FadeOut.duration(200)} style={{ flex: 1, opacity: st === "idle" ? 1 : 0.4 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <T s={24} w="800" ls={-0.03}>Como está a pista?</T>
              <Tap onPress={pop} scaleTo={0.95} style={{ paddingVertical: 8 }}>
                <T s={15} c={color.support}>Cancelar</T>
              </Tap>
            </View>
            <T s={14} c={color.text2} style={{ marginTop: 4 }}>Linha do Vale · agora · <Demo /></T>
            <T s={13} w="600" c={color.text2} style={{ marginTop: 22 }}>Piso</T>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }} accessibilityRole="radiogroup">
              {floors.map((f, i) => (
                <Tap key={f.name} onPress={() => setFloor(i)} scaleTo={0.95} feedback="select" accessibilityRole="radio" accessibilityState={{ checked: floor === i }} style={[styles.floor, { borderColor: floor === i ? color.accent : color.surface3, backgroundColor: floor === i ? color.hairline : "transparent" }]}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: f.c }} />
                  <T s={15} w="700">{f.name}</T>
                </Tap>
              ))}
            </View>
            <T s={13} w="600" c={color.text2} style={{ marginTop: 22 }}>Há mais alguma coisa?</T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
              {tags.map(([k, n]) => (
                <Pill key={k} label={n} on={!!on[k]} onPress={() => setOn({ ...on, [k]: !on[k] })} />
              ))}
            </View>
            <T s={13} w="600" c={color.text2} style={{ marginTop: 22 }}>Onde</T>
            <Seg value={sec} onChange={setSec} style={{ marginTop: 10 }} options={["Toda", "S1", "S2", "S3", "S4"].map((v) => ({ value: v, label: v }))} />
            {!photo ? (
              <Tap onPress={() => setPhoto(true)} scaleTo={0.98} style={styles.addPhoto}>
                <Svg width={18} height={16} viewBox="0 0 24 20" fill="none" stroke={color.support} strokeWidth={2} strokeLinejoin="round">
                  <Path d="M3 5h4l2-3h6l2 3h4v13H3z" />
                  <Circle cx={12} cy={11} r={4} />
                </Svg>
                <T s={15} w="600" c={color.support}>Juntar foto</T>
              </Tap>
            ) : (
              <Animated.View entering={ZoomIn.duration(300).easing(designEase)} style={styles.photo}>
                <Image source={require("../../assets/design/serra-laranja.jpg")} style={{ width: 52, height: 52, borderRadius: 12 }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T s={15} w="600">Foto do {sec === "Toda" ? "trilho" : sec}</T>
                  <T s={13} c={color.text2}>Localização incluída</T>
                </View>
                <Tap onPress={() => setPhoto(false)} scaleTo={0.9} accessibilityLabel="Tirar foto" style={styles.x}>
                  <Ico n="close" size={12} c={color.support} sw={2.4} />
                </Tap>
              </Animated.View>
            )}
          </Animated.View>
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 10 }}>
            <Animated.View entering={rise(0)} style={{ width: 96, height: 96, borderRadius: 48, overflow: "hidden", backgroundColor: color.bg }}>
              <Lou size={96} />
            </Animated.View>
            <Animated.View entering={rise(1)}>
              <T s={24} w="800" ls={-0.03}>Obrigado!</T>
            </Animated.View>
            <Animated.View entering={rise(2)}>
              <T s={15} c={color.support}>Quem vai à Linha do Vale já vê isto.</T>
            </Animated.View>
          </View>
        )}
        <View style={{ marginTop: 16 }}>
          <MorphButton state={st} wide={wide} height={58} busyMs={1300} labels={{ idle: "Enviar", ok: done ? "Voltar à pista" : undefined }} onPress={send} />
        </View>
      </Animated.View>
    </View>
  );
}

const APath = Animated.createAnimatedComponent(Path);
const ROUTE = "M60 20 C90 50 70 80 110 100 S160 120 150 150 S180 180 210 190";
function Route({ under, top }: { under: string; top: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(400, withTiming(1, { duration: 1200, easing: designEase }));
  }, [p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: 300 * (1 - p.value) }));
  return (
    <Svg width={264} height={200} viewBox="0 0 264 200" fill="none" style={{ position: "absolute", left: 0, top: 60 }}>
      <APath d={ROUTE} stroke={under} strokeWidth={9} strokeLinecap="round" strokeDasharray="300 300" animatedProps={props} />
      <APath d={ROUTE} stroke={top} strokeWidth={4.5} strokeLinecap="round" strokeDasharray="300 300" animatedProps={props} />
    </Svg>
  );
}

/** Cartão para partilhar uma descida: fundo foto, mapa ou liso. Os destinos são simulados. */
export function ShareScreen() {
  useHideTabBar(true);
  const top = useTopInset();
  const [bg, setBg] = useState<"foto" | "mapa" | "liso">("foto");
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState("");
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const plain = bg === "liso";
  const fg = plain ? color.onAccent : color.text;
  const targets = [
    { name: "Stories", icon: "◎", msg: "A abrir as Stories…" },
    { name: "Mensagens", icon: "✉", msg: "A abrir as mensagens…" },
    { name: saved ? "Guardado" : "Guardar", icon: saved ? "✓" : "↓", msg: "Guardado nas fotos" },
    { name: "Mais", icon: "···", msg: "A abrir a folha de partilha…" },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ModalTop />
      <View style={{ position: "absolute", left: 0, right: 0, top: top + 56, alignItems: "center" }}>
        <Animated.View entering={rise(0)} style={[styles.card, { backgroundColor: plain ? color.accent : color.surface }]}>
          {bg !== "liso" && (
            <Animated.View key={bg} entering={FadeIn.duration(400)} style={StyleSheet.absoluteFill}>
              <Image source={bg === "foto" ? require("../../assets/design/serra-laranja.jpg") : require("../../assets/design/curvas-nivel.jpg")} style={fillImg} resizeMode="cover" />
              <LinearGradient colors={["rgba(11,15,12,0.1)", "rgba(11,15,12,0)", "rgba(11,15,12,0.85)"]} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
            </Animated.View>
          )}
          <Route key={bg} under={plain ? color.accent : color.bg} top={plain ? color.onAccent : color.text} />
          <View style={{ position: "absolute", left: 18, top: 18, flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Logo size={18} tint={plain ? color.onAccent : color.accent} />
            <T s={16} w="800" italic ls={-0.05} c={fg}>loumer</T>
          </View>
          <View style={{ position: "absolute", left: 18, right: 18, bottom: 20 }}>
            <T s={13} w="600" c={fg} style={{ opacity: 0.8 }}>Linha do Vale · Sameiro</T>
            <T s={58} lh={58} w="800" ls={-0.05} num c={fg}>3:38,5</T>
            <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
              <T s={13} w="700" num c={plain ? color.onAccent : color.accent}>−2,0 s melhor pessoal</T>
              <T s={13} w="700" num c={fg} style={{ opacity: 0.8 }}>38.º</T>
            </View>
          </View>
        </Animated.View>
      </View>
      <Animated.View entering={rise(1)} style={{ position: "absolute", left: 16, right: 16, bottom: 44, gap: 20 }}>
        <Seg value={bg} onChange={setBg} bg={color.surface} options={[{ value: "foto", label: "Foto" }, { value: "mapa", label: "Mapa" }, { value: "liso", label: "Liso" }]} />
        <View style={{ flexDirection: "row" }}>
          {targets.map((x, k) => (
            <Tap
              key={k}
              onPress={() => {
                clearTimeout(t.current);
                if (k === 2) setSaved(true);
                setToast("");
                setTimeout(() => setToast(x.msg), 20);
                t.current = setTimeout(() => {
                  setToast("");
                  setSaved(false);
                }, 2100);
              }}
              scaleTo={0.9}
              accessibilityLabel={x.name}
              style={{ flex: 1, alignItems: "center", gap: 8 }}
            >
              <View style={[styles.target, k === 2 && saved && { backgroundColor: color.accent }]}>
                <T s={20} w="700" c={k === 2 && saved ? color.onAccent : color.text}>{x.icon}</T>
              </View>
              <T s={12} w="600" c={color.support}>{x.name}</T>
            </Tap>
          ))}
        </View>
      </Animated.View>
      {!!toast && <Toast text={toast} top={top + 10} />}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, height: 680, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: "#161D18", paddingTop: 8, paddingHorizontal: 16, paddingBottom: 40 },
  grab: { width: 36, height: 5, borderRadius: 3, backgroundColor: color.muted2, alignSelf: "center", marginBottom: 18 },
  floor: { flex: 1, height: 64, borderRadius: 16, borderWidth: 2, alignItems: "center", justifyContent: "center", gap: 6 },
  addPhoto: { marginTop: 18, height: 52, borderRadius: 14, borderWidth: 1, borderStyle: "dashed", borderColor: color.muted2, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  photo: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18, height: 52 },
  x: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.surface3, alignItems: "center", justifyContent: "center" },
  card: { width: 264, height: 470, borderRadius: 22, overflow: "hidden" },
  target: { width: 56, height: 56, borderRadius: 28, backgroundColor: color.surface3, alignItems: "center", justifyContent: "center" },
});
