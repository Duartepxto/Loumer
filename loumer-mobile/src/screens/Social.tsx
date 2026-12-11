import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Share, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeOut, SlideInDown, ZoomIn, useAnimatedProps, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { useHideTabBar, useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Wordmark } from "../ui/Brand";
import { BigButton, Pill, Seg } from "../ui/Design";
import { clock, num, rides, trackById, tracks } from "../data/demo";
import type { Pt } from "../data/geo";
import { timeColor } from "../theme/sectors";
import { rideTrail, useMyRides } from "../state/myRides";
import { whenLabel } from "../state/myRidesShared";
import { defaultTitle, useRideDetails } from "../state/rideDetails";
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
/** O percurso a desenhar-se no cartão, ajustado à caixa (a partir dos pontos reais da volta). */
function Route({ points, under, top }: { points: Pt[]; under: string; top: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(400, withTiming(1, { duration: 1200, easing: designEase }));
  }, [p]);
  const d = useMemo(() => {
    if (points.length < 2) return "";
    const xs = points.map((q) => q[0]);
    const ys = points.map((q) => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = Math.min(220 / (x1 - x0 || 1), 170 / (y1 - y0 || 1));
    const ox = (264 - (x1 - x0) * k) / 2;
    const oy = (200 - (y1 - y0) * k) / 2;
    return points.map((q, i) => `${i ? "L" : "M"}${(ox + (q[0] - x0) * k).toFixed(1)} ${(oy + (q[1] - y0) * k).toFixed(1)}`).join(" ");
  }, [points]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: 1200 * (1 - p.value) }));
  if (!d) return null;
  return (
    <Svg width={264} height={200} viewBox="0 0 264 200" fill="none" style={{ position: "absolute", left: 0, top: 60 }}>
      <APath d={d} stroke={under} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1200 1200" animatedProps={props} />
      <APath d={d} stroke={top} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1200 1200" animatedProps={props} />
    </Svg>
  );
}

type Card = { title: string; place: string; time: string; badge?: string; stats: string; points: Pt[]; example: boolean };

/** O que vai no cartão: uma volta tua gravada ("my:12"), uma descida de exemplo ("r1") ou a mais recente. */
function useCard(id: string | undefined): Card | null {
  const mine = useMyRides();
  const detId = id?.startsWith("my:") ? Number(id.slice(3)) : -1;
  const det = useRideDetails(detId);
  if (id?.startsWith("my:")) {
    const r = mine.find((x) => x.id === detId);
    if (!r) return null;
    const run = r.runs.filter((x) => !x.manual).sort((a, b) => a.time - b.time)[0];
    const t = run ? tracks.find((x) => x.id === run.trackId) : undefined;
    return {
      title: det.title ?? defaultTitle(r.started, r.mode, t?.name),
      place: t ? `${t.name} · ${t.zone}` : whenLabel(r.started),
      time: run ? clock(run.time, true) : clock(r.seconds),
      stats: `${num(r.distanceM / 1000, 1)} km · −${Math.round(r.dropM)} m · ${Math.round(r.maxSpeed)} km/h`,
      points: rideTrail(r.id),
      example: r.demo,
    };
  }
  // Um id de pista partilha a tua melhor descida nela.
  const onTrack = rides.filter((x) => x.trackId === id).sort((a, b) => (a.trackTime ?? 1e9) - (b.trackTime ?? 1e9))[0];
  const r = rides.find((x) => x.id === id) ?? onTrack ?? rides[0];
  const t = trackById(r.trackId ?? "");
  return {
    title: t.name,
    place: `${t.name} · ${t.zone}`,
    time: clock(r.trackTime ?? r.totalTime, true),
    badge: r.deltaBest === null ? "Primeira vez" : r.pr ? `−${num(Math.abs(r.deltaBest))} s melhor pessoal` : undefined,
    stats: `${num(r.distanceKm, 1)} km · −${r.dropM} m · ${Math.round(r.maxSpeed)} km/h`,
    points: r.points,
    example: true,
  };
}

/** Cartão para partilhar uma volta: fundo foto, mapa ou liso, com o percurso e o tempo. */
export function ShareScreen({ id }: { id?: string }) {
  useHideTabBar(true);
  const top = useTopInset();
  const card = useCard(id);
  const [bg, setBg] = useState<"foto" | "mapa" | "liso">("foto");
  const [toast, setToast] = useState("");
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  if (!card) return null;
  const plain = bg === "liso";
  const fg = plain ? color.onAccent : color.text;
  const say = (msg: string) => {
    clearTimeout(t.current);
    setToast(msg);
    t.current = setTimeout(() => setToast(""), 2000);
  };
  // A folha de partilha do telemóvel com o texto da volta (WhatsApp, Mensagens, Instagram…).
  const share = async () => {
    const text = [`${card.title} — ${card.time}`, card.badge, card.stats, "Gravado com o Loumer"].filter(Boolean).join("\n");
    try {
      const res = await Share.share({ message: text, title: card.title });
      if (res.action === Share.sharedAction) say("Partilhado");
    } catch {
      say("Não deu para abrir a partilha");
    }
  };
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
          <Route key={bg} points={card.points} under={plain ? color.accent : color.bg} top={plain ? color.onAccent : color.text} />
          <View style={{ position: "absolute", left: 18, top: 18, flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Wordmark size={20} tint={plain ? color.onAccent : color.accent} text={fg} />
          </View>
          <View style={{ position: "absolute", left: 18, right: 18, bottom: 20 }}>
            <T s={13} w="600" c={fg} style={{ opacity: 0.8 }} numberOfLines={1}>{card.title === card.place.split(" · ")[0] ? card.place : `${card.title} · ${card.place}`}</T>
            <T s={58} lh={58} w="800" ls={-0.05} num c={fg} adjustsFontSizeToFit numberOfLines={1}>{card.time}</T>
            {card.badge && <T s={13} w="700" num c={plain ? color.onAccent : timeColor.pb} style={{ marginTop: 6 }}>{card.badge}</T>}
            <T s={13} w="600" num c={fg} style={{ opacity: 0.8, marginTop: 4 }}>{card.stats}</T>
          </View>
        </Animated.View>
      </View>
      <Animated.View entering={rise(1)} style={{ position: "absolute", left: 16, right: 16, bottom: 44, gap: 16 }}>
        <Seg value={bg} onChange={setBg} bg={color.surface} options={[{ value: "foto", label: "Foto" }, { value: "mapa", label: "Mapa" }, { value: "liso", label: "Liso" }]} />
        <BigButton label="Partilhar" height={56} onPress={() => void share()} />
        <T s={12} lh={17} c={color.text2} center>Por agora partilha o texto da volta. Partilhar o cartão como imagem precisa de dois pacotes novos.</T>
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
});
