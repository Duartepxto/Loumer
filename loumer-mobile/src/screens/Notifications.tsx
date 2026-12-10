import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useNav, type Route } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Demo, Page, T } from "../ui/Kit";
import { Lou } from "../ui/Lou";
import { Tap } from "../ui/Tap";

type Note = { id: string; ini: string; title: string; sub: string; to: Route; yellow?: boolean };
const today: Note[] = [
  { id: "a", ini: "IC", title: "A Inês bateu o teu tempo na Linha do Vale por 1,2 s.", sub: "há 20 min · Classificação", to: { name: "rider", id: "ines" } },
  { id: "b", ini: "Lou", title: "Trilhos secos no Sameiro até quarta. Boa altura para atacar o S3.", sub: "há 2 h · Condições", to: { name: "weather" }, yellow: true },
  { id: "c", ini: "BI", title: "Revisão da forqueta da Bisonte daqui a 6 h de uso.", sub: "há 5 h · Garagem", to: { name: "garage" } },
];
const week: Note[] = [
  { id: "d", ini: "38", title: "Subiste 6 lugares na Linha do Vale.", sub: "sábado · Classificação", to: { name: "track", id: "linha-do-vale" } },
  { id: "e", ini: "PRO", title: "O teu teste Pro acaba daqui a 2 dias.", sub: "sexta · Subscrição", to: { name: "subscription" }, yellow: true },
  { id: "f", ini: "MS", title: "O Marco reportou lama no S2 da Pedra Solta.", sub: "quarta · Condições", to: { name: "track", id: "pedra-solta" } },
];

/** Ponto amarelo de "não lida": encolhe e desaparece quando se lê. */
function Dot({ on }: { on: boolean }) {
  const v = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    v.value = withTiming(on ? 1 : 0, { duration: 300, easing: designEase });
  }, [on, v]);
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: v.value }] }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: color.accent }, st]} />;
}

export function NotificationsScreen() {
  const { push } = useNav();
  const [read, setRead] = useState<Record<string, boolean>>({});
  const unread = [...today, ...week].some((n) => !read[n.id]);
  const item = (n: Note, i: number, base: number) => {
    const r = !!read[n.id];
    return (
      <Animated.View key={n.id} entering={rise(0, base + i * 50)}>
        <Tap
          onPress={() => {
            setRead({ ...read, [n.id]: true });
            push(n.to);
          }}
          scaleTo={0.98}
          style={{ flexDirection: "row", gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: color.hairline }}
        >
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: n.yellow ? color.accent : color.surface3, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
            {n.ini === "Lou" ? <Lou size={40} /> : <T s={13} w="800" c={n.yellow ? color.onAccent : color.text}>{n.ini}</T>}
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <T s={15} lh={20} w={r ? "400" : "600"}>{n.title}</T>
            <T s={13} num c={color.text2}>{n.sub}</T>
          </View>
          <Dot on={!r} />
        </Tap>
      </Animated.View>
    );
  };
  return (
    <Page backBg="transparent" tabBar={false} right={<Demo />}>
      <View style={{ paddingHorizontal: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
          <Animated.View entering={rise(0)}>
            <T s={34} w="800" ls={-0.035}>Notificações</T>
          </Animated.View>
          <Tap onPress={() => setRead({ a: true, b: true, c: true, d: true, e: true, f: true })} disabled={!unread} hitSlop={10} scaleTo={0.94}>
            <T s={14} w="600" c={unread ? color.accent : "#58655B"} style={{ paddingVertical: 8 }}>Marcar como lidas</T>
          </Tap>
        </View>
        <Animated.View entering={rise(1)}>
          <T s={13} w="600" c={color.text2} style={{ marginTop: 22 }}>Hoje</T>
        </Animated.View>
        {today.map((n, i) => item(n, i, 100))}
        <Animated.View entering={rise(0, 300)}>
          <T s={13} w="600" c={color.text2} style={{ marginTop: 24 }}>Esta semana</T>
        </Animated.View>
        {week.map((n, i) => item(n, i, 350))}
      </View>
    </Page>
  );
}
