import { useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from "react-native";
import Animated, { FadeIn, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useHideTabBar, useNav, type Route } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { TrackTile } from "../ui/Trace";
import { clock, friendById, friendRuns, num, rides, trackById } from "../data/demo";
import { useGarage, type GarageBike } from "../state/garage";
import { Back, Demo, Ico, T } from "../ui/Kit";
import { Lou } from "../ui/Lou";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";

/** Três pontos a saltar: o Lou está a escrever. */
function Typing() {
  return (
    <View style={{ flexDirection: "row", gap: 5, paddingVertical: 6 }} accessibilityLabel="O Lou está a escrever">
      {[0, 1, 2].map((i) => (
        <Bounce key={i} i={i} />
      ))}
    </View>
  );
}
function Bounce({ i }: { i: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(i * 150, withRepeat(withSequence(withTiming(1, { duration: 300 }), withTiming(0, { duration: 300 }), withTiming(0, { duration: 300 })), -1));
  }, [y, i]);
  const st = useAnimatedStyle(() => ({ opacity: 0.35 + y.value * 0.65, transform: [{ translateY: -y.value * 4 }] }));
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: color.text2 }, st]} />;
}

function Mine({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <Animated.View entering={rise(0, delay)} style={styles.mine}>
      <T s={16} lh={22}>{children}</T>
    </Animated.View>
  );
}

/** Perguntas rápidas. A segunda usa a bike da tua garagem, se já a criaste. */
function extras(bike: GarageBike | undefined): { q: string; a: string; link: string; to: Route }[] {
  return [
    { q: "Como estão os trilhos?", a: "Vê a previsão hora a hora e a melhor janela sem chuva. O estado do piso em cada pista chega com os relatos de quem lá desce.", link: "Ver meteorologia", to: { name: "weather" } },
    bike
      ? { q: "Pressão dos pneus", a: `A ${bike.name} tem ${bike.setup.frontPsi} psi à frente e ${bike.setup.rearPsi} atrás. Com raízes húmidas, muita gente tira 1 psi a cada um.`, link: `Abrir a ${bike.name}`, to: { name: "garage", id: bike.id } }
      : { q: "Pressão dos pneus", a: "Ainda não tens nenhuma bike na garagem. Adiciona-a com as pressões e a suspensão, e eu passo a saber.", link: "Adicionar bike", to: { name: "addBike", modal: true } },
  ];
}

/** Conversa com o Lou. Por agora as respostas são escritas por nós a partir dos teus dados (sem IA). */
export function AssistantScreen() {
  const { push } = useNav();
  // A caixa de escrever ocupa o fundo: a barra de baixo sai.
  useHideTabBar(true);
  const top = useTopInset();
  const [firstTyping, setFirstTyping] = useState(true);
  const [asked, setAsked] = useState<number[]>([]);
  const [typing, setTyping] = useState(-1);
  const [text, setText] = useState("");
  const scroll = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    const t = setTimeout(() => setFirstTyping(false), 1200);
    return () => clearTimeout(t);
  }, []);
  const ask = (i: number) => {
    if (asked.includes(i)) return;
    setAsked([...asked, i]);
    setTyping(i);
    setTimeout(() => setTyping(-1), 1300);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 1400);
  };
  const garage = useGarage();
  const extra = extras(garage[0]);
  // A tua última descida de exemplo, o setor onde mais perdes e o amigo mais rápido nessa pista.
  const ride = rides[0];
  const vale = trackById(ride.trackId ?? "");
  const rival = friendRuns.filter((r) => r.trackId === vale.id).sort((a, b) => a.time - b.time)[0];
  const rivalName = rival ? (friendById(rival.who)?.name.split(" ")[0] ?? "") : "";
  const gaps = ride.sectorTimes.map((t, i) => t - (rival?.sectors[i] ?? ride.sectorBest[i]));
  const worst = gaps.indexOf(Math.max(...gaps));
  const sName = vale.sectors[worst]?.name ?? "";
  const mineS = ride.sectorTimes[worst];
  const theirS = rival?.sectors[worst] ?? ride.sectorBest[worst];
  const headH = top + 56;
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={[styles.head, { height: headH, paddingTop: top }]}>
        <Back bg="transparent" />
        <View style={styles.louAv}>
          <Lou size={38} />
        </View>
        <View style={{ gap: 1, marginLeft: 6, flex: 1 }}>
          <T s={17} w="700">Lou</T>
          <T s={12} c={color.text2}>Conhece as tuas descidas e os trilhos</T>
        </View>
        <Demo />
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 24, gap: 18 }} showsVerticalScrollIndicator={false}>
        <Mine delay={100}>Onde perco mais tempo na {vale.name}?</Mine>
        {firstTyping ? (
          <Typing />
        ) : (
          <Animated.View entering={rise(0)} style={styles.answer}>
            <T s={16} lh={23}>
              No S{worst + 1} ({sName}). Fazes <T s={16} w="700" num>{clock(mineS, true)}</T>{rival ? <>, {rivalName} faz <T s={16} w="700" num>{clock(theirS, true)}</T></> : <>, o teu melhor é <T s={16} w="700" num>{clock(theirS, true)}</T></>}. São <T s={16} w="700" num c={color.accent}>{num(mineS - theirS)} s</T> só nesse setor.
            </T>
            <View style={styles.quote}>
              {([["Tu", mineS, "#58655B"], [rival ? rivalName : "Melhor", theirS, color.accent]] as [string, number, string][]).map(([n, v, c]) => (
                <View key={n} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <T s={13} c={color.text2} style={{ width: 44 }}>{n}</T>
                  <View style={{ flex: 1 }}>
                    <Animated.View entering={FadeIn.delay(200).duration(500)} style={{ height: 6, borderRadius: 3, backgroundColor: c, width: `${Math.round((Math.min(mineS, theirS) / v) * 92)}%` }} />
                  </View>
                  <T s={13} w="600" num right style={{ width: 56 }}>{clock(v, true)}</T>
                </View>
              ))}
            </View>
            <T s={16} lh={23}>Na próxima, foca-te nesse setor e depois compara no fantasma da análise.</T>
          </Animated.View>
        )}
        {!firstTyping && (
          <>
            <Mine delay={650}>E se só tiver uma hora?</Mine>
            <Animated.View entering={rise(0, 1250)} style={[styles.answer, { gap: 10 }]}>
              <T s={16} lh={23}>Sobe pela estrada e faz isto duas vezes:</T>
              <Tap onPress={() => push({ name: "track", id: vale.id })} scaleTo={0.98} style={styles.link}>
                <TrackTile points={vale.points} width={36} height={36} radius={8} pins={false} delay={1400} />
                <View style={{ flex: 1 }}>
                  <T s={15} w="600">{vale.name}</T>
                  <T s={12} num c={color.text2}>foca no S{worst + 1} · 2 descidas de {clock(ride.trackTime ?? 0)} + subidas</T>
                </View>
                <Ico n="chevron" size={14} c={color.text2} />
              </Tap>
            </Animated.View>
          </>
        )}
        {asked.map((i) => (
          <View key={i} style={{ gap: 18 }}>
            <Mine>{extra[i].q}</Mine>
            {typing === i ? (
              <Typing />
            ) : (
              <Animated.View entering={rise(0)} style={[styles.answer, { gap: 10 }]}>
                <T s={16} lh={23}>{extra[i].a}</T>
                <Tap onPress={() => push(extra[i].to)} scaleTo={0.98} style={[styles.link, { height: 48, justifyContent: "space-between" }]}>
                  <T s={15} w="600">{extra[i].link}</T>
                  <Ico n="chevron" size={14} c={color.text2} />
                </Tap>
              </Animated.View>
            )}
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {extra.map((e, i) =>
            asked.includes(i) ? null : (
              <Animated.View key={e.q} entering={FadeIn.duration(300)}>
                <Tap onPress={() => ask(i)} scaleTo={0.95} style={styles.suggest}>
                  <T s={14} w="500" c={color.support}>{e.q}</T>
                </Tap>
              </Animated.View>
            ),
          )}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={styles.input}>
            <TextInput value={text} onChangeText={setText} placeholder="Pergunta ao Lou" placeholderTextColor={color.text2} selectionColor={color.accent} style={styles.field} />
          </View>
          <Tap disabled={!text.trim()} onPress={() => setText("")} scaleTo={0.9} accessibilityLabel="Enviar" style={[styles.send, text.trim() ? { backgroundColor: color.accent } : null]}>
            <Ico n="send" size={18} c={text.trim() ? color.onAccent : "#58655B"} />
          </Tap>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 8, paddingRight: 16, borderBottomWidth: 1, borderBottomColor: "#19201B", backgroundColor: color.bg, zIndex: 2 },
  louAv: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.surface, overflow: "hidden" },
  mine: { alignSelf: "flex-end", maxWidth: 260, backgroundColor: color.surface3, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomLeftRadius: 20, borderBottomRightRadius: 6, paddingVertical: 11, paddingHorizontal: 15 },
  answer: { gap: 12, paddingRight: 24 },
  quote: { gap: 8, paddingVertical: 2, paddingLeft: 14, borderLeftWidth: 2, borderLeftColor: color.surface3 },
  chip: { height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1, justifyContent: "center" },
  set: { alignSelf: "flex-start", height: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: color.accent, flexDirection: "row", alignItems: "center", gap: 8 },
  link: { flexDirection: "row", alignItems: "center", gap: 12, height: 56, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.hairline },
  bottom: { paddingTop: 10, paddingHorizontal: 16, paddingBottom: 34, backgroundColor: color.bg, gap: 10 },
  suggest: { height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: color.surface, justifyContent: "center" },
  input: { flex: 1, height: 48, borderRadius: 24, backgroundColor: color.surface, justifyContent: "center", paddingHorizontal: 16 },
  field: { color: color.text, fontSize: 16, fontFamily: "Inter_500Medium", outlineStyle: "none" } as object,
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.surface3, alignItems: "center", justifyContent: "center" },
});
