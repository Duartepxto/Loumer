import { useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from "react-native";
import Animated, { FadeIn, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useHideTabBar, useNav, type Route } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { TrackTile } from "../ui/Trace";
import { trackById } from "../data/demo";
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

const extra: { q: string; a: string; link: string; to: Route }[] = [
  { q: "Como está o Monte Frio?", a: "Húmido. O solo está a 52 % e o pinhal faz sombra, por isso seca devagar. Amanhã à tarde deve estar bom.", link: "Ver meteorologia", to: { name: "weather" } },
  { q: "Pressão dos pneus", a: "Para a Bisonte no seco: 23 psi à frente e 25 atrás. Com raízes húmidas, tira 1 psi a cada um.", link: "Abrir a Bisonte", to: { name: "garage" } },
];

/** Conversa com o Lou. As respostas são de demonstração, escritas à mão. */
export function AssistantScreen() {
  const { push } = useNav();
  // A caixa de escrever ocupa o fundo: a barra de baixo sai.
  useHideTabBar(true);
  const top = useTopInset();
  const [firstTyping, setFirstTyping] = useState(true);
  const [rem, setRem] = useState<"ask" | "yes" | "no">("ask");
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
  const vale = trackById("linha-do-vale");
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
        <Mine delay={100}>Onde perco tempo no S2?</Mine>
        {firstTyping ? (
          <Typing />
        ) : (
          <Animated.View entering={rise(0)} style={styles.answer}>
            <T s={16} lh={23}>
              Travas cedo à entrada da Pedreira. Chegas a <T s={16} w="700" num>31 km/h</T>, o Tiago chega a <T s={16} w="700" num>35</T>. São <T s={16} w="700" num c={color.accent}>0,3 s</T> perdidos nos primeiros 80 m.
            </T>
            <View style={styles.quote}>
              {[["Tu", 78, "#58655B", "31 km/h"], ["Tiago", 88, color.accent, "35 km/h"]].map(([n, w, c, v]) => (
                <View key={n as string} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <T s={13} c={color.text2} style={{ width: 44 }}>{n}</T>
                  <View style={{ flex: 1 }}>
                    <Animated.View entering={FadeIn.delay(200).duration(500)} style={{ height: 6, borderRadius: 3, backgroundColor: c as string, width: `${w}%` }} />
                  </View>
                  <T s={13} w="600" num right style={{ width: 56 }}>{v}</T>
                </View>
              ))}
            </View>
            <T s={16} lh={23}>Solta o travão até à pedra grande e trava só aí. Amanhã está seco até às 11h. Lembro-te às 9h?</T>
            {rem === "ask" && (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Tap onPress={() => setRem("yes")} scaleTo={0.95} feedback="medium" style={[styles.chip, { borderColor: color.accent }]}>
                  <T s={14} w="600" c={color.accent}>Sim, às 9h</T>
                </Tap>
                <Tap onPress={() => setRem("no")} scaleTo={0.95} style={[styles.chip, { borderColor: "#2B352E" }]}>
                  <T s={14} w="600" c={color.support}>Agora não</T>
                </Tap>
              </View>
            )}
            {rem === "yes" && (
              <Animated.View entering={ZoomIn.duration(300).easing(designEase)} accessibilityLiveRegion="polite" style={styles.set}>
                <Ico n="check" size={14} c={color.onAccent} sw={2.6} />
                <T s={14} w="700" c={color.onAccent}>Lembro-te amanhã às 9h</T>
              </Animated.View>
            )}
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
                  <T s={15} w="600">Linha do Vale</T>
                  <T s={12} num c={color.text2}>foca no S2 · 2 × 3:40 + subidas · 58 min</T>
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
