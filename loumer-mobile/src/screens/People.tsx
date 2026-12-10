import { useEffect, useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useHideTabBar, useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Pill, Seg, Toggle } from "../ui/Design";
import { Avatar, Demo, Ico, Page, T } from "../ui/Kit";
import { MorphButton, type MorphState } from "../ui/Morph";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";

const fieldStyle = { height: 48, borderBottomWidth: 1, borderBottomColor: "#2B352E", color: color.text, fontSize: 17, fontFamily: "Inter_600SemiBold", padding: 0, outlineStyle: "none" } as object;

/** Editar o perfil: sobe de baixo, guarda com o botão que se transforma (simulado). */
export function EditProfileScreen() {
  const { pop } = useNav();
  useHideTabBar(true);
  const top = useTopInset();
  const [name, setName] = useState("Diogo Pires");
  const [zone, setZone] = useState("Braga");
  const [bio, setBio] = useState("DH e enduro desde 2021. Sábados no Sameiro.");
  const [disc, setDisc] = useState<Record<string, boolean>>({ DH: true, Enduro: true });
  const [pub, setPub] = useState(true);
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
        <View style={{ width: 70, alignItems: "flex-end" }}>
          <Demo />
        </View>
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

const lists = [
  [
    ["IC", "Inês Costa", "3:27,0 no Vale · ontem"],
    ["TF", "Tiago Ferreira", "2.º no Vale · 3:24,9"],
    ["MS", "Marco Silva", "Reportou lama na Pedra Solta"],
    ["JR", "Joana Rocha", "Série de 21 dias"],
  ],
  [
    ["IC", "Inês Costa", "Segue-te desde março"],
    ["AL", "André Lopes", "Segue-te desde ontem"],
    ["RM", "Rita Mendes", "5 descidas esta semana"],
    ["TF", "Tiago Ferreira", "Segue-te desde 2024"],
  ],
  [
    ["RM", "Rui Machado", "1.º na Linha do Vale · 3:21,4"],
    ["PA", "Pedro Alves", "4.º na Linha do Vale"],
    ["CS", "Carla Sousa", "Rola no Monte Frio"],
    ["NF", "Nuno Faria", "3 amigos em comum"],
  ],
];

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

/** Quem segues, quem te segue, e sugestões. */
export function FriendsScreen() {
  const { push } = useNav();
  const [tab, setTab] = useState<"0" | "1" | "2">("0");
  const [q, setQ] = useState("");
  const [fol, setFol] = useState<Record<string, boolean>>({ IC: true, TF: true, MS: true, JR: true });
  const k = Number(tab);
  const rows = lists[k].filter(([, n]) => n.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Page backBg="transparent" right={<Demo />}>
      <View style={{ paddingHorizontal: 16 }}>
        <Animated.View entering={rise(0)}>
          <T s={34} w="800" ls={-0.035}>Amigos</T>
        </Animated.View>
        <Animated.View entering={rise(1)} style={styles.search}>
          <Ico n="search" size={18} c={color.text2} />
          <TextInput value={q} onChangeText={setQ} placeholder="Procurar riders" placeholderTextColor={color.text2} selectionColor={color.accent} accessibilityLabel="Procurar riders" style={{ flex: 1, color: color.text, fontSize: 16, fontFamily: "Inter_500Medium", outlineStyle: "none" } as object} />
        </Animated.View>
        <Animated.View entering={rise(2)}>
          <Seg value={tab} onChange={setTab} bg={color.surface} style={{ marginTop: 14 }} options={[{ value: "0", label: "A seguir · 148" }, { value: "1", label: "Seguidores · 212" }, { value: "2", label: "Sugestões" }]} />
        </Animated.View>
        <View key={tab} style={{ marginTop: 8 }}>
          {k === 2 && (
            <Animated.View entering={rise(0)}>
              <T s={13} c={color.text2} style={{ paddingTop: 10, paddingBottom: 2 }}>Rolam nas mesmas pistas que tu</T>
            </Animated.View>
          )}
          {rows.map(([ini, name, sub], i) => (
            <Animated.View key={ini + name} entering={rise(i, 150)} style={styles.person}>
              <Tap onPress={() => push({ name: "rider", id: ini })} scaleTo={0.98} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minWidth: 0 }}>
                <Avatar ini={ini} size={40} />
                <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                  <T s={15} w="600">{name}</T>
                  <T s={13} num c={color.text2} numberOfLines={1}>{sub}</T>
                </View>
              </Tap>
              <Follow on={!!fol[ini]} off={k === 1 ? "Seguir de volta" : "Seguir"} onPress={() => setFol({ ...fol, [ini]: !fol[ini] })} />
            </Animated.View>
          ))}
          {rows.length === 0 && (
            <Animated.View entering={FadeIn.duration(300)}>
              <T s={15} c={color.text2} style={{ paddingVertical: 24 }}>Ninguém com esse nome.</T>
            </Animated.View>
          )}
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

const duels = [
  { id: "linha-do-vale", name: "Linha do Vale", her: "3:27,0", me: "3:38,5", gap: "11,5 s atrás", pct: 46, ahead: false },
  { id: "pedra-solta", name: "Pedra Solta", her: "2:51,2", me: "2:58,7", gap: "7,5 s atrás", pct: 30, ahead: false },
  { id: "curvas-do-pinhal", name: "Curvas do Pinhal", her: "4:15,0", me: "4:12,8", gap: "2,2 s à frente", pct: 8.8, ahead: true },
];

/** Perfil de outro rider: seguir, desafiar, e os tempos dela contra os teus. */
export function RiderScreen() {
  const { push } = useNav();
  const [f, setF] = useState(false);
  return (
    <Page backBg="transparent" right={<Demo />}>
      <View style={{ paddingHorizontal: 16 }}>
        <Animated.View entering={rise(0)} style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Avatar ini="IC" size={76} />
          <View style={{ flex: 1, gap: 3 }}>
            <T s={26} w="800" ls={-0.03}>Inês Costa</T>
            <T s={14} c={color.text2}>Braga · enduro e DH · segue-te</T>
          </View>
        </Animated.View>
        <Animated.View entering={rise(1)} style={{ flexDirection: "row", gap: 10, marginTop: 18 }}>
          <Follow on={f} onPress={() => setF(!f)} off="Seguir de volta" h={46} grow />
          <Tap onPress={() => push({ name: "assistant" })} scaleTo={0.95} style={styles.challenge}>
            <T s={15} w="600">Desafiar</T>
          </Tap>
        </Animated.View>
        <Animated.View entering={rise(2)} style={styles.stats}>
          {[["538", "Descidas", color.text], [f ? "1 205" : "1 204", "Seguidores", color.text], ["3", "Coroas", color.accent]].map(([v, l, c]) => (
            <View key={l} style={{ flex: 1, gap: 2 }}>
              <T s={26} w="800" ls={-0.03} num c={c}>{v}</T>
              <T s={12} c={color.text2}>{l}</T>
            </View>
          ))}
        </Animated.View>
        <Animated.View entering={rise(3)} style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 26 }}>
          <T s={20} w="700" ls={-0.02}>Inês contra ti</T>
          <T s={13} c={color.text2}>Inês · tu</T>
        </Animated.View>
        {duels.map((d, i) => (
          <Animated.View key={d.id} entering={rise(0, 300 + i * 50)}>
            <Tap onPress={() => push({ name: "track", id: d.id })} scaleTo={0.98} style={styles.duel}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ico n="route" size={16} c={color.text2} />
                  <T s={16} w="600">{d.name}</T>
                </View>
                <T s={13} w="700" num c={d.ahead ? color.accent : color.text2}>{d.gap}</T>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <T s={14} w="700" num style={{ width: 56 }}>{d.her}</T>
                <Duel pct={d.pct} ahead={d.ahead} delay={600 + i * 60} />
                <T s={14} w="700" num right style={{ width: 56 }}>{d.me}</T>
              </View>
            </Tap>
          </Animated.View>
        ))}
        <Animated.View entering={rise(0, 500)}>
          <T s={20} w="700" ls={-0.02} style={{ marginTop: 28, marginBottom: 4 }}>Últimas descidas</T>
        </Animated.View>
        {[
          ["Linha do Vale · novo recorde", "Ontem, 16:12", "3:27,0", true],
          ["Raízes do Bom Jesus", "Sexta, 18:40", "2:41,9", false],
        ].map(([t, s, v, rec], i) => (
          <Animated.View key={t as string} entering={rise(0, 550 + i * 50)}>
            <Tap onPress={() => push({ name: "ride", id: "r1" })} scaleTo={0.98} style={[styles.last, i === 0 && styles.line]}>
              <View style={{ flex: 1, gap: 2 }}>
                <T s={15} w="600">{t}</T>
                <T s={13} c={color.text2}>{s}</T>
              </View>
              <T s={17} w={rec ? "800" : "700"} num c={rec ? color.accent : color.text}>{v}</T>
            </Tap>
          </Animated.View>
        ))}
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
  challenge: { height: 46, paddingHorizontal: 18, borderRadius: 23, backgroundColor: color.surface3, justifyContent: "center" },
  stats: { flexDirection: "row", marginTop: 22, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.hairline },
  duel: { gap: 10, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: color.hairline },
  last: { flexDirection: "row", alignItems: "center", gap: 12, height: 60 },
  line: { borderBottomWidth: 1, borderBottomColor: color.hairline },
});
