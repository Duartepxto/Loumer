import { useEffect, useRef, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  FadeIn,
  SlideInRight,
  ZoomIn,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { useHideTabBar, useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Logo } from "../ui/Brand";
import { BigButton } from "../ui/Design";
import { Back, Demo, Ico, T, fillImg } from "../ui/Kit";
import { MorphButton, danger, type MorphState } from "../ui/Morph";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";

const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);

/** Abanar para a esquerda e direita quando algo está errado. */
function useNudge() {
  const x = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const nudge = () => {
    x.value = withSequence(withTiming(-5, { duration: 90 }), withTiming(5, { duration: 90 }), withTiming(-3, { duration: 90 }), withTiming(0, { duration: 90 }));
  };
  return [style, nudge] as const;
}

/** Círculo azul a pulsar (a tua posição). */
function Pulse({ cx, cy, delay = 1600 }: { cx: number; cy: number; delay?: number }) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.value = withDelay(delay, withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1, false));
  }, [k, delay]);
  const props = useAnimatedProps(() => ({ r: 12 * (0.6 + k.value * 2), opacity: 0.55 * (1 - k.value) }));
  return <ACircle cx={cx} cy={cy} fill={color.gps} animatedProps={props} />;
}

const Apple = ({ tint }: { tint: string }) => (
  <Svg width={16} height={19} viewBox="0 0 16 18" fill={tint}>
    <Path d="M13 9.6c0-2 1.6-2.9 1.7-3a3.7 3.7 0 0 0-2.9-1.6c-1.2-.1-2.4.7-3 .7s-1.6-.7-2.6-.7A3.9 3.9 0 0 0 2.9 7c-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2s1.4-.6 2.6-.6 1.5.6 2.6.6 1.7-1 2.4-2a8 8 0 0 0 1-2.2A3.4 3.4 0 0 1 13 9.6zM11 3.4A3.4 3.4 0 0 0 11.8 1a3.5 3.5 0 0 0-2.3 1.2 3.2 3.2 0 0 0-.8 2.3A2.9 2.9 0 0 0 11 3.4z" />
  </Svg>
);
const Google = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24">
    <Path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" fill="#EEF0E8" />
    <Path d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#C8CFC6" />
    <Path d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9z" fill="#A8B2AA" />
    <Path d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z" fill="#EEF0E8" />
  </Svg>
);

/** Boas-vindas: serra ao fim da tarde e as três formas de entrar (simuladas). */
export function EntryScreen() {
  const { push } = useNav();
  useHideTabBar(true);
  const top = useTopInset();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Animated.View entering={FadeIn.duration(1200).easing(designEase)} style={StyleSheet.absoluteFill}>
        <Image source={require("../../assets/design/inicio-serra.jpg")} style={fillImg} resizeMode="cover" accessibilityLabel="Encosta do Sameiro ao fim da tarde" />
      </Animated.View>
      <LinearGradient colors={["rgba(11,15,12,0.35)", "rgba(11,15,12,0)", "rgba(11,15,12,0.75)", color.bg]} locations={[0, 0.3, 0.6, 0.82]} style={StyleSheet.absoluteFill} />
      <Animated.View entering={rise(0, 200)} style={{ position: "absolute", left: 20, right: 16, top: top + 26, flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Logo size={32} />
        <T s={28} w="800" italic ls={-0.05}>loumer</T>
        <View style={{ marginLeft: "auto" }}>
          <Demo c="rgba(238,240,232,0.6)" />
        </View>
      </Animated.View>
      <View style={{ position: "absolute", left: 20, right: 20, bottom: 40 }}>
        <Animated.View entering={rise(0, 350)}>
          <T s={44} lh={44} w="800" ls={-0.045}>{"Desce mais\nrápido em Braga."}</T>
        </Animated.View>
        <Animated.View entering={rise(0, 420)}>
          <T s={16} lh={23} c={color.support} style={{ marginTop: 12 }}>Tempos ao décimo, condições ao minuto e o Lou ao teu lado.</T>
        </Animated.View>
        <Animated.View entering={rise(0, 500)} style={{ gap: 10, marginTop: 28 }}>
          <Tap onPress={() => push({ name: "gpsPermission" })} scaleTo={0.97} style={[styles.auth, { backgroundColor: color.text }]}>
            <Apple tint={color.bg} />
            <T s={17} w="700" c={color.bg}>Continuar com a Apple</T>
          </Tap>
          <Tap onPress={() => push({ name: "gpsPermission" })} scaleTo={0.97} style={[styles.auth, { backgroundColor: color.surface3 }]}>
            <Google />
            <T s={17} w="600">Continuar com o Google</T>
          </Tap>
          <Tap onPress={() => push({ name: "emailLogin" })} scaleTo={0.97} style={{ height: 44, alignItems: "center", justifyContent: "center" }}>
            <T s={15} w="600" c={color.support}>Usar email</T>
          </Tap>
        </Animated.View>
        <Animated.View entering={rise(0, 560)}>
          <T s={12} lh={17} c="#58655B" center style={{ marginTop: 8 }}>Ao continuar aceitas os Termos e a Privacidade.</T>
        </Animated.View>
      </View>
    </View>
  );
}

/** Uma caixa do código: o número salta ao entrar; o cursor pisca na próxima. */
function CodeBox({ ch, cur, err }: { ch?: string; cur: boolean; err: boolean }) {
  const blink = useSharedValue(1);
  useEffect(() => {
    blink.value = withRepeat(withSequence(withTiming(1, { duration: 500 }), withTiming(0, { duration: 0 }), withTiming(0, { duration: 500 }), withTiming(1, { duration: 0 })), -1);
  }, [blink]);
  const caret = useAnimatedStyle(() => ({ opacity: blink.value }));
  return (
    <View style={[styles.box, { borderColor: err ? danger : cur ? color.accent : ch ? "#2B352E" : color.hairline }]}>
      {ch ? (
        <Animated.View entering={ZoomIn.duration(200).easing(designEase)}>
          <T s={26} w="800" num>{ch}</T>
        </Animated.View>
      ) : cur ? (
        <Animated.View style={[{ width: 2, height: 26, backgroundColor: color.accent }, caret]} />
      ) : null}
    </View>
  );
}

/** Entrar com email: primeiro o email (com um erro de propósito na demo), depois o código. */
export function EmailLoginScreen() {
  const { push } = useNav();
  useHideTabBar(true);
  const top = useTopInset();
  const [step, setStep] = useState(0);
  const [emErr, setEmErr] = useState(false);
  const [fixed, setFixed] = useState(false);
  const [send, setSend] = useState<MorphState>("idle");
  const [code, setCode] = useState("");
  const [err, setErr] = useState(false);
  const [v, setV] = useState<"" | MorphState>("");
  const [left, setLeft] = useState(30);
  const [emNudge, doEmNudge] = useNudge();
  const [codeNudge, doCodeNudge] = useNudge();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (step !== 1 || left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [step, left]);
  const typeIn = (c: string, then: () => void) => {
    setCode("");
    setErr(false);
    c.split("").forEach((_, i) => later(() => setCode(c.slice(0, i + 1)), 90 * (i + 1)));
    later(then, 90 * c.length + 200);
  };
  const sendCode = () => {
    if (!emErr) {
      setEmErr(true);
      doEmNudge();
      return;
    }
    if (!fixed) return setFixed(true);
    setSend("busy");
    later(() => {
      setStep(1);
      setSend("idle");
      setLeft(30);
    }, 900);
  };
  const bad = emErr && !fixed;
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={[styles.top, { top: top + 10 }]}>
        <Back bg="transparent" />
        <Demo />
      </View>
      <View style={{ position: "absolute", left: 20, right: 20, top: top + 68, bottom: 40 }}>
        {step === 0 ? (
          <View style={{ flex: 1 }}>
            <Animated.View entering={rise(0)}>
              <T s={32} lh={34} w="800" ls={-0.035}>Qual é o teu email?</T>
            </Animated.View>
            <Animated.View entering={rise(1)}>
              <T s={15} c={color.support} style={{ marginTop: 8 }}>Mandamos um código. Sem palavra-passe.</T>
            </Animated.View>
            <Animated.View entering={rise(2)} style={[{ gap: 6, marginTop: 28 }, emNudge]}>
              <T s={13} w="600" c={bad ? danger : color.text2}>Email</T>
              <View style={[styles.email, { borderBottomColor: bad ? danger : fixed ? color.success : color.accent }]}>
                <T s={18} w="600">{fixed ? "diogo@exemplo.pt" : "diogo@exemplo"}</T>
              </View>
            </Animated.View>
            {bad && (
              <Animated.View entering={rise(0)}>
                <T s={14} c={danger} style={{ marginTop: 10 }} accessibilityRole="alert">Falta o domínio. Ex.: diogo@exemplo.pt</T>
              </Animated.View>
            )}
            {fixed && (
              <Animated.View entering={rise(0)}>
                <T s={14} c={color.success} style={{ marginTop: 10 }}>Corrigido.</T>
              </Animated.View>
            )}
            <View style={{ flex: 1 }} />
            <MorphButton state={send} wide height={58} busyMs={900} labels={{ idle: bad ? "Corrigir para .pt" : "Enviar código" }} onPress={sendCode} />
          </View>
        ) : (
          <Animated.View entering={SlideInRight.duration(460).easing(designEase)} style={{ flex: 1 }}>
            <T s={32} lh={34} w="800" ls={-0.035}>Código</T>
            <T s={15} c={color.support} style={{ marginTop: 8 }}>Enviámos 6 números para diogo@exemplo.pt</T>
            <Animated.View style={[{ flexDirection: "row", gap: 8, marginTop: 28 }, codeNudge]} accessibilityLabel="Código de 6 números">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <CodeBox key={i} ch={code[i]} cur={i === code.length && !v} err={err} />
              ))}
            </Animated.View>
            {err && (
              <Animated.View entering={rise(0)}>
                <T s={14} c={danger} style={{ marginTop: 12 }} accessibilityRole="alert">Código errado. Tens mais 2 tentativas.</T>
              </Animated.View>
            )}
            <View style={{ flexDirection: "row", gap: 8, marginTop: 18 }}>
              <Tap
                onPress={() => !v && typeIn("482916", () => {
                  setV("busy");
                  later(() => setV("ok"), 1000);
                })}
                scaleTo={0.95}
                style={[styles.chip, { backgroundColor: color.surface3 }]}
              >
                <T s={14} w="600">Colar código do email</T>
              </Tap>
              <Tap
                onPress={() => !v && typeIn("111111", () => {
                  setErr(true);
                  doCodeNudge();
                })}
                scaleTo={0.95}
                style={[styles.chip, { borderWidth: 1, borderStyle: "dashed", borderColor: color.muted2 }]}
              >
                <T s={14} w="600" c={color.support}>Demo: código errado</T>
              </Tap>
            </View>
            <Tap
              onPress={() => {
                if (left > 0) return;
                setCode("");
                setErr(false);
                setLeft(30);
              }}
              scaleTo={0.97}
              style={{ alignSelf: "flex-start", marginTop: 14, paddingVertical: 8 }}
            >
              <T s={14} w="600" num c={left > 0 ? "#58655B" : color.accent}>{left > 0 ? `Reenviar em 0:${String(left).padStart(2, "0")}` : "Reenviar código"}</T>
            </Tap>
            <View style={{ flex: 1 }} />
            {v && (
              <MorphButton
                state={v as MorphState}
                wide={false}
                height={58}
                busyMs={1000}
                labels={{ idle: "" }}
                onPress={() => {}}
              />
            )}
            {v === "ok" && <OkThen onDone={() => push({ name: "gpsPermission" })} />}
          </Animated.View>
        )}
      </View>
    </View>
  );
}

/** Depois do certo, mostra "Continuar". */
function OkThen({ onDone }: { onDone: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 600);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <Animated.View entering={rise(0)} style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
      <BigButton label="Continuar" height={58} onPress={onDone} />
    </Animated.View>
  );
}

const GPS_ROUTE = "M120 60 C150 110 130 150 170 180 S230 210 215 260 S250 310 280 350";

/** Pedir a localização: o traço desenha-se até ao ponto azul que pulsa. */
export function GpsPermissionScreen() {
  const { popToRoot } = useNav();
  useHideTabBar(true);
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(400, withTiming(1, { duration: 1600, easing: designEase }));
  }, [p]);
  const draw = useAnimatedProps(() => ({ strokeDashoffset: 420 * (1 - p.value) }));
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ position: "absolute", left: 0, right: 0, top: 0, height: 470, overflow: "hidden" }}>
        <Animated.View entering={FadeIn.duration(1000)} style={[StyleSheet.absoluteFill, { opacity: 0.7 }]}>
          <Image source={require("../../assets/design/relevo.jpg")} style={fillImg} resizeMode="cover" />
        </Animated.View>
        <LinearGradient colors={["rgba(11,15,12,0.2)", color.bg]} style={StyleSheet.absoluteFill} />
        <Svg width="100%" height="100%" viewBox="0 0 390 470" preserveAspectRatio="xMidYMid slice" fill="none" style={StyleSheet.absoluteFill}>
          <APath d={GPS_ROUTE} stroke={color.bg} strokeWidth={10} strokeLinecap="round" strokeDasharray="420 420" animatedProps={draw} />
          <APath d={GPS_ROUTE} stroke={color.text} strokeWidth={5} strokeLinecap="round" strokeDasharray="420 420" animatedProps={draw} />
          <Pulse cx={215} cy={260} />
          <Circle cx={215} cy={260} r={9} fill={color.gps} stroke={color.text} strokeWidth={3} />
        </Svg>
      </View>
      <View style={{ position: "absolute", left: 20, right: 20, top: 440, bottom: 40 }}>
        <Animated.View entering={rise(0, 500)}>
          <T s={34} lh={36} w="800" ls={-0.035}>Para cronometrar, precisamos do GPS.</T>
        </Animated.View>
        <Animated.View entering={rise(0, 580)}>
          <T s={16} lh={23} c={color.support} style={{ marginTop: 12 }}>Usamos a localização precisa só enquanto gravas. Assim reconhecemos a pista sozinhos e damos-te os setores ao décimo.</T>
        </Animated.View>
        <View style={{ flex: 1 }} />
        <Animated.View entering={rise(0, 660)} style={{ gap: 10 }}>
          <BigButton label="Permitir localização" height={58} onPress={popToRoot} />
          <Tap onPress={popToRoot} scaleTo={0.97} style={{ height: 44, alignItems: "center", justifyContent: "center" }}>
            <T s={15} w="600" c={color.support}>Agora não</T>
          </Tap>
        </Animated.View>
      </View>
    </View>
  );
}

/** Sem GPS (simulado): o círculo de precisão encolhe até o sinal ficar bom. */
export function NoGpsScreen() {
  const { pop, setTab, popToRoot } = useNav();
  const top = useTopInset();
  const [acc, setAcc] = useState(38);
  const [nudgeSt, nudge] = useNudge();
  useEffect(() => {
    if (acc <= 3) return;
    const t = setTimeout(() => setAcc(Math.max(3, Math.round(acc * 0.82))), 900);
    return () => clearTimeout(t);
  }, [acc]);
  const weak = acc > 8;
  const lvl = acc > 25 ? 1 : acc > 12 ? 2 : acc > 5 ? 3 : 4;
  const on = weak ? color.accent : color.success;
  const r = useSharedValue(Math.min(150, acc * 2.2));
  useEffect(() => {
    r.value = withTiming(Math.min(150, acc * 2.2), { duration: 1000, easing: designEase });
  }, [acc, r]);
  const circle = useAnimatedProps(() => ({ r: r.value }));
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ position: "absolute", left: 0, right: 0, top: 0, height: 520, overflow: "hidden" }}>
        <Image source={require("../../assets/design/relevo.jpg")} style={[fillImg, { opacity: 0.45 }]} resizeMode="cover" />
        <LinearGradient colors={["rgba(11,15,12,0.3)", color.bg]} style={StyleSheet.absoluteFill} />
        <Svg width="100%" height={520} viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
          <ACircle cx={195} cy={280} fill="rgba(78,168,255,0.12)" stroke={color.gps} strokeWidth={1.5} strokeDasharray="4 5" animatedProps={circle} />
          <Circle cx={195} cy={280} r={7} fill={color.gps} stroke={color.text} strokeWidth={2.5} opacity={weak ? 0.5 : 1} />
        </Svg>
      </View>
      <View style={[styles.top, { top: top + 10 }]}>
        <Back bg="transparent" />
        <Demo />
      </View>
      <View style={{ position: "absolute", left: 16, right: 16, top: 470 }}>
        <Animated.View entering={rise(0)} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 3, height: 16 }}>
            {[5, 9, 13, 16].map((h, i) => (
              <View key={h} style={{ width: 4, height: h, borderRadius: 1, backgroundColor: lvl > i ? on : "#2B352E" }} />
            ))}
          </View>
          <T s={15} w="600">{weak ? "Sinal fraco" : "GPS pronto"}</T>
          <T s={15} num c={color.text2}>± {acc} m</T>
        </Animated.View>
        <Animated.View key={String(weak)} entering={rise(1)}>
          <T s={28} lh={31} w="800" ls={-0.03} style={{ marginTop: 16 }}>{weak ? "À espera de GPS" : "Pronto. Podes arrancar."}</T>
          <T s={15} lh={22} c={color.support} style={{ marginTop: 8 }}>{weak ? "Sai de baixo das árvores um minuto. Com sinal fraco não dá para tempos ao décimo." : "Partida da Linha do Vale a 40 m. Reconhecemos a pista sozinhos."}</T>
        </Animated.View>
        <Animated.View style={nudgeSt}>
          <Tap
            onPress={() => {
              if (weak) return nudge();
              popToRoot();
              setTab("record");
            }}
            scaleTo={0.97}
            feedback="medium"
            style={[styles.rec, { backgroundColor: weak ? color.surface3 : color.accent }]}
          >
            <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: weak ? "#58655B" : color.onAccent }} />
            <T s={18} w="800" c={weak ? "#58655B" : color.onAccent}>Gravar</T>
          </Tap>
        </Animated.View>
        {weak && (
          <Tap onPress={pop} scaleTo={0.97} style={{ alignSelf: "center", marginTop: 8, padding: 8 }}>
            <T s={14} w="600" c={color.support}>Gravar mesmo assim, sem tempos</T>
          </Tap>
        )}
      </View>
    </View>
  );
}

/** Sem rede (simulado): o mapa offline continua e diz-se o que funciona. */
export function NoNetworkScreen() {
  const { push } = useNav();
  const top = useTopInset();
  const [n, setN] = useState(12);
  useEffect(() => {
    const t = setInterval(() => setN((x) => (x <= 0 ? 12 : x - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Image source={require("../../assets/design/mapa-offline.jpg")} style={fillImg} resizeMode="cover" />
      <View style={{ position: "absolute", left: 0, top: 380, width: 190, bottom: 0, backgroundColor: "rgba(11,15,12,0.84)" }} />
      <T s={13} lh={18} w="600" c={color.text2} style={{ position: "absolute", left: 24, top: 520, width: 140 }}>Monte Frio não está descarregado</T>
      <Animated.View entering={rise(0, 200)} style={[styles.banner, { top: top + 62 }]} accessibilityRole="alert">
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color.bg} strokeWidth={2.2} strokeLinecap="round">
          <Path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0M12 19h.01M3 3l18 18" />
        </Svg>
        <T s={15} w="700" c={color.bg} style={{ flex: 1 }} numberOfLines={1}>Sem rede · offline</T>
        <T s={12} w="600" num c={color.muted2}>{n === 0 ? "a tentar…" : `tenta de novo em ${n} s`}</T>
      </Animated.View>
      <View style={[styles.top, { top: top + 10 }]}>
        <Back bg="rgba(11,15,12,0.6)" />
        <Demo />
      </View>
      <Animated.View entering={rise(0, 400)} style={styles.works}>
        <T s={17} w="700">O que funciona sem rede</T>
        <View style={{ marginTop: 10 }}>
          {[
            ["Gravar e cronometrar", "Sim", true],
            ["Mapa do Sameiro e Bom Jesus", "Sim", true],
            ["Classificações e condições", "Quando voltar a rede", false],
          ].map(([l, v, ok], i) => (
            <View key={l as string} style={[styles.workRow, i < 2 && { borderBottomWidth: 1, borderBottomColor: color.surface3 }]}>
              <T s={15}>{l}</T>
              <T s={15} w={ok ? "700" : "600"} c={ok ? color.success : color.text2}>{v}</T>
            </View>
          ))}
        </View>
        <Tap onPress={() => push({ name: "offlineMaps" })} scaleTo={0.98} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
          <T s={13} num c={color.text2}>2 descidas à espera de enviar</T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <T s={13} w="600" c={color.accent}>Mapas offline</T>
            <Ico n="chevron" size={12} c={color.accent} />
          </View>
        </Tap>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: "absolute", left: 8, right: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", zIndex: 3 },
  auth: { height: 56, borderRadius: 28, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  email: { height: 52, borderBottomWidth: 2, justifyContent: "center" },
  box: { flex: 1, height: 60, borderRadius: 14, backgroundColor: color.surface, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  chip: { height: 38, paddingHorizontal: 14, borderRadius: 19, justifyContent: "center" },
  rec: { marginTop: 22, height: 64, borderRadius: 32, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  banner: { position: "absolute", left: 16, right: 16, height: 48, borderRadius: 24, backgroundColor: color.text, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16 },
  works: { position: "absolute", left: 8, right: 8, bottom: 106, borderRadius: 28, backgroundColor: color.surface, padding: 18 },
  workRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", height: 44 },
});
