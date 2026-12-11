import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useNav, type Route } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Demo, Page, T } from "../ui/Kit";
import { Lou } from "../ui/Lou";
import { Tap } from "../ui/Tap";
import { clock, friendById, friendRuns, num, rides, trackById, whenShort } from "../data/demo";
import { useGarage } from "../state/garage";

type Note = { id: string; ini: string; title: string; sub: string; to: Route; yellow?: boolean };
const DAY = 86400000;
const ago = (ts: number) => {
  const h = Math.round((Date.now() - ts) / 3600000);
  return h < 24 ? `há ${Math.max(1, h)} h` : whenShort(ts).split(" · ")[0].toLowerCase();
};

/** Notificações a partir dos exemplos: amigos mais rápidos do que tu numa pista e a garagem. */
function notes(hasBike: boolean): { today: Note[]; week: Note[] } {
  const out: (Note & { at: number })[] = [];
  for (const r of friendRuns) {
    const mine = rides.filter((x) => x.trackId === r.trackId && x.trackTime !== null).map((x) => x.trackTime as number);
    if (!mine.length || Date.now() - r.started > 7 * DAY) continue;
    const best = Math.min(...mine);
    const f = friendById(r.who);
    const t = trackById(r.trackId);
    if (!f) continue;
    out.push({
      id: `${r.who}-${r.started}`,
      ini: f.ini,
      at: r.started,
      title: r.time < best ? `${f.name.split(" ")[0]} está ${num(best - r.time)} s à tua frente na ${t.name}.` : `${f.name.split(" ")[0]} desceu a ${t.name} em ${clock(r.time, true)}. Estás à frente.`,
      sub: `${ago(r.started)} · Classificação`,
      to: { name: "track", id: t.id },
    });
  }
  if (!hasBike) out.push({ id: "bike", ini: "Lou", at: Date.now() - 3600000, title: "Adiciona a tua bike para guardares as pressões e a suspensão com cada volta.", sub: "Garagem", to: { name: "addBike", modal: true }, yellow: true });
  out.sort((a, b) => b.at - a.at);
  const cut = Date.now() - DAY;
  return { today: out.filter((n) => n.at >= cut), week: out.filter((n) => n.at < cut) };
}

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
  const garage = useGarage();
  const { today, week } = notes(garage.length > 0);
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
    <Page backBg="transparent" right={<Demo />}>
      <View style={{ paddingHorizontal: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
          <Animated.View entering={rise(0)}>
            <T s={34} w="800" ls={-0.035}>Notificações</T>
          </Animated.View>
          <Tap onPress={() => setRead(Object.fromEntries([...today, ...week].map((n) => [n.id, true])))} disabled={!unread} hitSlop={10} scaleTo={0.94}>
            <T s={14} w="600" c={unread ? color.accent : "#58655B"} style={{ paddingVertical: 8 }}>Marcar como lidas</T>
          </Tap>
        </View>
        {today.length > 0 && (
          <Animated.View entering={rise(1)}>
            <T s={13} w="600" c={color.text2} style={{ marginTop: 22 }}>Hoje</T>
          </Animated.View>
        )}
        {today.map((n, i) => item(n, i, 100))}
        {week.length > 0 && (
          <Animated.View entering={rise(0, 300)}>
            <T s={13} w="600" c={color.text2} style={{ marginTop: 24 }}>Esta semana</T>
          </Animated.View>
        )}
        {week.map((n, i) => item(n, i, 350))}
        {today.length + week.length === 0 && <T s={15} c={color.text2} style={{ marginTop: 24 }}>Nada de novo.</T>}
      </View>
    </Page>
  );
}
