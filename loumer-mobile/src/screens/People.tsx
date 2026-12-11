import { useEffect, useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useHideTabBar, useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Pill, Toggle } from "../ui/Design";
import { clock, friendById, friendRuns, friends, num, rides, trackById, tracks, whenShort } from "../data/demo";
import { timeColor } from "../theme/sectors";
import { getProfile, saveProfile } from "../state/profile";
import { Avatar, Demo, Ico, Page, T } from "../ui/Kit";
import { MorphButton, type MorphState } from "../ui/Morph";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";

const fieldStyle = { height: 48, borderBottomWidth: 1, borderBottomColor: "#2B352E", color: color.text, fontSize: 17, fontFamily: "Inter_600SemiBold", padding: 0, outlineStyle: "none" } as object;

/** Editar o perfil: sobe de baixo e guarda no telemóvel, com o botão que se transforma. */
export function EditProfileScreen() {
  const { pop } = useNav();
  useHideTabBar(true);
  const top = useTopInset();
  const me = getProfile();
  const [name, setName] = useState(me.name);
  const [zone, setZone] = useState(me.zone);
  const [bio, setBio] = useState(me.bio);
  const [disc, setDisc] = useState<Record<string, boolean>>(Object.fromEntries(me.disciplines.map((d) => [d, true])));
  const [pub, setPub] = useState(me.public);
  const [st, setSt] = useState<MorphState>("idle");
  const [wide, setWide] = useState(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const ini = name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const save = () => {
    if (st === "ok") return pop();
    if (st !== "idle") return;
    saveProfile({ name: name.trim() || me.name, zone: zone.trim(), bio: bio.trim(), disciplines: Object.keys(disc).filter((k) => disc[k]), public: pub });
    setSt("busy");
    setWide(false);
    timers.current.push(
      setTimeout(() => {
        setSt("ok");
        timers.current.push(setTimeout(() => setWide(true), 700));
      }, 1300),
    );
  };
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={[styles.bar, { top: top + 10 }]}>
        <Tap onPress={pop} scaleTo={0.95} style={{ paddingVertical: 10, width: 70 }}>
          <T s={16} c={color.support}>Cancelar</T>
        </Tap>
        <T s={17} w="700">Editar perfil</T>
        <View style={{ width: 70 }} />
      </View>
      <View style={[styles.form, { top: top + 72 }]}>
        <Animated.View entering={rise(0)} style={{ alignItems: "center", gap: 10 }}>
          <Avatar ini={ini || "?"} size={92} me />
          <Tap scaleTo={0.95} style={{ paddingVertical: 6, paddingHorizontal: 10 }}>
            <T s={15} w="600" c={color.accent}>Mudar foto</T>
          </Tap>
        </Animated.View>
        <Animated.View entering={rise(1)} style={{ gap: 6, marginTop: 14 }}>
          <T s={13} w="600" c={color.text2}>Nome</T>
          <TextInput value={name} onChangeText={setName} style={fieldStyle} selectionColor={color.accent} accessibilityLabel="Nome" />
        </Animated.View>
        <Animated.View entering={rise(2)} style={{ gap: 6, marginTop: 16 }}>
          <T s={13} w="600" c={color.text2}>Zona</T>
          <TextInput value={zone} onChangeText={setZone} style={fieldStyle} selectionColor={color.accent} accessibilityLabel="Zona" />
        </Animated.View>
        <Animated.View entering={rise(3)} style={{ gap: 6, marginTop: 16 }}>
          <T s={13} w="600" c={color.text2}>Sobre ti</T>
          <TextInput value={bio} onChangeText={setBio} multiline style={[fieldStyle, { height: undefined, minHeight: 64, fontSize: 16, fontFamily: "Inter_500Medium", lineHeight: 22, paddingVertical: 10 }]} selectionColor={color.accent} accessibilityLabel="Sobre ti" />
        </Animated.View>
        <Animated.View entering={rise(4)}>
          <T s={13} w="600" c={color.text2} style={{ marginTop: 20 }}>O que rolas</T>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            {["DH", "Enduro", "Trail"].map((n) => (
              <Pill key={n} label={n} on={!!disc[n]} onPress={() => setDisc({ ...disc, [n]: !disc[n] })} />
            ))}
          </View>
        </Animated.View>
        <Animated.View entering={rise(5)} style={styles.pub}>
          <View style={{ flex: 1, gap: 2 }}>
            <T s={16}>Perfil público</T>
            <Animated.View key={String(pub)} entering={FadeIn.duration(250)}>
              <T s={13} c={color.text2}>{pub ? "Aparece nas classificações com nome" : `Nas classificações apareces como ${ini}`}</T>
            </Animated.View>
          </View>
          <Toggle on={pub} onChange={setPub} label="Perfil público" />
        </Animated.View>
      </View>
      <View style={{ position: "absolute", left: 16, right: 16, bottom: 40 }}>
        <MorphButton state={st} wide={wide} height={58} busyMs={1300} labels={{ idle: "Guardar", ok: "Ver perfil" }} onPress={save} />
      </View>
    </View>
  );
}

/** Uma linha sobre a última descida de um amigo. */
function lastLine(id: string) {
  const last = friendRuns.filter((r) => r.who === id).sort((a, b) => b.started - a.started)[0];
  return last ? `${clock(last.time, true)} na ${trackById(last.trackId).name} · ${whenShort(last.started).split(" · ")[0].toLowerCase()}` : "Sem descidas";
}

/** Botão seguir: amarelo quando ainda não segues, cinzento quando já segues. */
function Follow({ on, onPress, off = "Seguir", h = 34, grow }: { on: boolean; onPress: () => void; off?: string; h?: number; grow?: boolean }) {
  return (
    <Tap onPress={onPress} scaleTo={0.94} feedback="medium" accessibilityState={{ selected: on }} style={[{ height: h, paddingHorizontal: 14, borderRadius: h / 2, backgroundColor: on ? color.surface3 : color.accent, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 }, grow && { flex: 1 }]}>
      {on && grow && (
        <Animated.View entering={ZoomIn.duration(300).easing(designEase)}>
          <Ico n="check" size={14} sw={2.6} />
        </Animated.View>
      )}
      <T s={grow ? 15 : 13} w="800" c={on ? color.text : color.onAccent}>{on ? "A seguir" : off}</T>
    </Tap>
  );
}

/** Os teus amigos (exemplo). Procurar e seguir outras pessoas vem com as contas. */
export function FriendsScreen() {
  const { push } = useNav();
  const [q, setQ] = useState("");
  const [fol, setFol] = useState<Record<string, boolean>>(Object.fromEntries(friends.map((f) => [f.id, true])));
  const rows = friends.filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Page backBg="transparent" right={<Demo />}>
      <View style={{ paddingHorizontal: 16 }}>
        <Animated.View entering={rise(0)}>
          <T s={34} w="800" ls={-0.035}>Amigos</T>
        </Animated.View>
        <Animated.View entering={rise(1)} style={styles.search}>
          <Ico n="search" size={18} c={color.text2} />
          <TextInput value={q} onChangeText={setQ} placeholder="Procurar nos teus amigos" placeholderTextColor={color.text2} selectionColor={color.accent} accessibilityLabel="Procurar nos teus amigos" style={{ flex: 1, color: color.text, fontSize: 16, fontFamily: "Inter_500Medium", outlineStyle: "none" } as object} />
        </Animated.View>
        <View style={{ marginTop: 8 }}>
          {rows.map((f, i) => (
            <Animated.View key={f.id} entering={rise(i, 150)} style={styles.person}>
              <Tap onPress={() => push({ name: "rider", id: f.id })} scaleTo={0.98} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minWidth: 0 }}>
                <Avatar ini={f.ini} size={40} />
                <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                  <T s={15} w="600">{f.name}</T>
                  <T s={13} num c={color.text2} numberOfLines={1}>{lastLine(f.id)}</T>
                </View>
              </Tap>
              <Follow on={!!fol[f.id]} onPress={() => setFol({ ...fol, [f.id]: !fol[f.id] })} />
            </Animated.View>
          ))}
          {rows.length === 0 && (
            <Animated.View entering={FadeIn.duration(300)}>
              <T s={15} c={color.text2} style={{ paddingVertical: 24 }}>Ninguém com esse nome.</T>
            </Animated.View>
          )}
          <T s={13} lh={19} c={color.text2} style={{ paddingTop: 18 }}>Encontrar e seguir outras pessoas chega com as contas.</T>
        </View>
      </View>
    </Page>
  );
}

/** Barra a partir do meio: para a esquerda se estás atrás, para a direita se estás à frente. */
function Duel({ pct, ahead, delay }: { pct: number; ahead: boolean; delay: number }) {
  const g = useSharedValue(0);
  useEffect(() => {
    g.value = withDelay(delay, withTiming(1, { duration: 700, easing: designEase }));
  }, [g, delay]);
  const st = useAnimatedStyle(() => ({ width: `${pct * g.value}%` }));
  return (
    <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: color.hairline }}>
      <Animated.View style={[{ position: "absolute", top: 0, bottom: 0, borderRadius: 3, backgroundColor: ahead ? color.accent : color.text2 }, ahead ? { left: "50%" } : { right: "50%" }, st]} />
      <View style={{ position: "absolute", left: "50%", top: -4, width: 1, height: 14, backgroundColor: color.muted2 }} />
    </View>
  );
}

/** Perfil de um amigo: os tempos dele contra os teus em cada pista e as últimas descidas. */
export function RiderScreen({ id }: { id?: string }) {
  const { push } = useNav();
  const f = friendById(id ?? "") ?? friends[0];
  const [on, setOn] = useState(true);
  const first = f.name.split(" ")[0];
  const theirs = friendRuns.filter((r) => r.who === f.id);
  const duels = tracks
    .map((t) => {
      const her = theirs.filter((r) => r.trackId === t.id).sort((a, b) => a.time - b.time)[0];
      const mine = rides.filter((r) => r.trackId === t.id && r.trackTime !== null).sort((a, b) => (a.trackTime as number) - (b.trackTime as number))[0];
      if (!her || !mine) return null;
      const gap = Math.round(((mine.trackTime as number) - her.time) * 10) / 10;
      return { id: t.id, name: t.name, her: her.time, me: mine.trackTime as number, gap, pct: Math.min(50, (Math.abs(gap) / her.time) * 400) };
    })
    .filter((d): d is NonNullable<typeof d> => d !== null);
  const crowns = tracks.filter((t) => t.record && theirs.some((r) => r.trackId === t.id && r.time === t.record!.time)).length;
  return (
    <Page backBg="transparent" right={<Demo />}>
      <View style={{ paddingHorizontal: 16 }}>
        <Animated.View entering={rise(0)} style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Avatar ini={f.ini} size={76} />
          <View style={{ flex: 1, gap: 3 }}>
            <T s={26} w="800" ls={-0.03}>{f.name}</T>
            <T s={14} c={color.text2}>Braga · {f.bike}</T>
          </View>
        </Animated.View>
        <Animated.View entering={rise(1)} style={{ flexDirection: "row", gap: 10, marginTop: 18 }}>
          <Follow on={on} onPress={() => setOn(!on)} h={46} grow />
        </Animated.View>
        <Animated.View entering={rise(2)} style={styles.stats}>
          {[[String(theirs.length), "Descidas", color.text], [String(new Set(theirs.map((r) => r.trackId)).size), "Pistas", color.text], [String(crowns), "Recordes", timeColor.best]].map(([v, l, c]) => (
            <View key={l} style={{ flex: 1, gap: 2 }}>
              <T s={26} w="800" ls={-0.03} num c={c}>{v}</T>
              <T s={12} c={color.text2}>{l}</T>
            </View>
          ))}
        </Animated.View>
        {duels.length > 0 && (
          <Animated.View entering={rise(3)} style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 26 }}>
            <T s={20} w="700" ls={-0.02}>{first} contra ti</T>
            <T s={13} c={color.text2}>{first} · tu</T>
          </Animated.View>
        )}
        {duels.map((d, i) => (
          <Animated.View key={d.id} entering={rise(0, 300 + i * 50)}>
            <Tap onPress={() => push({ name: "track", id: d.id })} scaleTo={0.98} style={styles.duel}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ico n="route" size={16} c={color.text2} />
                  <T s={16} w="600">{d.name}</T>
                </View>
                <T s={13} w="700" num c={d.gap < 0 ? timeColor.pb : color.text2}>{d.gap < 0 ? `${num(-d.gap)} s à frente` : `${num(d.gap)} s atrás`}</T>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <T s={14} w="700" num style={{ width: 56 }}>{clock(d.her, true)}</T>
                <Duel pct={d.pct} ahead={d.gap < 0} delay={600 + i * 60} />
                <T s={14} w="700" num right style={{ width: 56 }}>{clock(d.me, true)}</T>
              </View>
            </Tap>
          </Animated.View>
        ))}
        <Animated.View entering={rise(0, 500)}>
          <T s={20} w="700" ls={-0.02} style={{ marginTop: 28, marginBottom: 4 }}>Últimas descidas</T>
        </Animated.View>
        {[...theirs]
          .sort((a, b) => b.started - a.started)
          .map((r, i) => {
            const t = trackById(r.trackId);
            const rec = t.record?.time === r.time;
            return (
              <Animated.View key={r.started} entering={rise(0, 550 + i * 50)}>
                <Tap onPress={() => push({ name: "track", id: t.id })} scaleTo={0.98} style={[styles.last, i < theirs.length - 1 && styles.line]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T s={15} w="600">{t.name}{rec ? " · recorde" : ""}</T>
                    <T s={13} c={color.text2}>{whenShort(r.started).replace(" · ", ", ")}</T>
                  </View>
                  <T s={17} w={rec ? "800" : "700"} num c={rec ? timeColor.best : color.text}>{clock(r.time, true)}</T>
                </Tap>
              </Animated.View>
            );
          })}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", left: 16, right: 16, height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", zIndex: 2 },
  form: { position: "absolute", left: 16, right: 16 },
  pub: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 64, marginTop: 14, borderBottomWidth: 1, borderBottomColor: color.hairline },
  search: { height: 46, borderRadius: 23, backgroundColor: color.surface, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, marginTop: 16 },
  person: { flexDirection: "row", alignItems: "center", gap: 12, height: 64, borderBottomWidth: 1, borderBottomColor: color.hairline },
  stats: { flexDirection: "row", marginTop: 22, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.hairline },
  duel: { gap: 10, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: color.hairline },
  last: { flexDirection: "row", alignItems: "center", gap: 12, height: 60 },
  line: { borderBottomWidth: 1, borderBottomColor: color.hairline },
});
