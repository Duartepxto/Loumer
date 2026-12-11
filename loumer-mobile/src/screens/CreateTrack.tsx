import { useMemo, useRef, useState, type ComponentRef } from "react";
import { PanResponder, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, type GestureResponderEvent } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Circle, Polyline } from "react-native-svg";
import { num } from "../data/demo";
import type { Pt } from "../data/geo";
import { useHideTabBar, useNav } from "../nav/nav";
import { rise } from "../theme/motion";
import { sectorColor } from "../theme/sectors";
import { color, difficulty, layout, type Difficulty } from "../theme/tokens";
import { BigButton, Pill, Seg } from "../ui/Design";
import { DifficultyMark } from "../ui/DifficultyMark";
import { Back, T } from "../ui/Kit";
import { MapAttribution, MapTiles } from "../ui/MapTiles";
import { useTopInset } from "../ui/Screen";
import { regionFor } from "../ui/Trace";
import { rideSamples } from "../state/myRides";
import { MIN_SECTOR_M, MIN_TRACK_M, createTrack, cumulative } from "../state/userTracks";

const MAP_H = 300;
const fmt = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${num(m / 1000, 2)} km`);

/** Índice do ponto cuja distância acumulada está mais perto de `m`. */
function indexAt(cum: number[], m: number) {
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] < m) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 && m - cum[lo - 1] < cum[lo] - m ? lo - 1 : lo;
}

/**
 * Barra com duas pegas: a partida e a meta do troço, ao longo da distância da volta.
 * Arrastas a pega mais perto do dedo; a pista tem pelo menos MIN_TRACK_M.
 */
function RangeBar({ total, a, b, onChange, onDrag }: { total: number; a: number; b: number; onChange: (a: number, b: number) => void; onDrag: (on: boolean) => void }) {
  const w = useRef(1);
  const left = useRef(0);
  const box = useRef<ComponentRef<typeof View>>(null);
  const which = useRef<"a" | "b">("a");
  const cur = useRef({ a, b });
  cur.current = { a, b };
  const move = (x: number) => {
    const m = Math.max(0, Math.min(total, (x / w.current) * total));
    const { a: ca, b: cb } = cur.current;
    if (which.current === "a") onChange(Math.min(m, cb - MIN_TRACK_M), cb);
    else onChange(ca, Math.max(m, ca + MIN_TRACK_M));
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        // Posição do dedo em relação ao ecrã, menos o início da barra (medido quando aparece).
        onPanResponderGrant: (_e, g) => {
          box.current?.measureInWindow((x, _y, width) => {
            left.current = x;
            w.current = Math.max(1, width);
          });
          const m = ((g.x0 - left.current) / w.current) * total;
          which.current = Math.abs(m - cur.current.a) <= Math.abs(m - cur.current.b) ? "a" : "b";
          onDrag(true);
          move(g.x0 - left.current);
        },
        onPanResponderMove: (_e, g) => move(g.moveX - left.current),
        onPanResponderRelease: () => onDrag(false),
        onPanResponderTerminate: () => onDrag(false),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [total],
  );
  const pa = (a / total) * 100;
  const pb = (b / total) * 100;
  return (
    <View
      ref={box}
      onLayout={() =>
        box.current?.measureInWindow((x, _y, width) => {
          left.current = x;
          w.current = Math.max(1, width);
        })
      }
      style={styles.range}
      {...pan.panHandlers}
      accessibilityLabel={`Troço de ${fmt(a)} a ${fmt(b)} da volta`}
    >
      <View pointerEvents="none" style={styles.rail} />
      <View pointerEvents="none" style={[styles.railOn, { left: `${pa}%`, width: `${pb - pa}%` }]} />
      <View pointerEvents="none" style={[styles.knob, { left: `${pa}%` }]} />
      <View pointerEvents="none" style={[styles.knob, styles.knobEnd, { left: `${pb}%` }]} />
    </View>
  );
}

/**
 * Criar uma pista a partir de um troço de uma gravação tua.
 * Escolhes a partida e a meta (arrastando na barra ou tocando no mapa), quantos setores,
 * o nome e a dificuldade. A pista fica no telemóvel e todas as tuas voltas são analisadas outra vez.
 */
export function CreateTrackScreen({ rideId }: { rideId: number }) {
  const { pop, push } = useNav();
  useHideTabBar(true);
  const top = useTopInset();
  const { width } = useWindowDimensions();
  const samples = useMemo(() => rideSamples(rideId), [rideId]);
  const pts = useMemo(() => samples.map((s) => [s.x, s.y] as Pt), [samples]);
  const cum = useMemo(() => cumulative(pts), [pts]);
  const total = cum[cum.length - 1] ?? 0;
  const [a, setA] = useState(0);
  const [b, setB] = useState(total);
  const [dragging, setDragging] = useState(false);
  const [name, setName] = useState("");
  const [diff, setDiff] = useState<Difficulty>("vermelha");
  const [disc, setDisc] = useState<"Downhill" | "Enduro">("Downhill");
  const len = b - a;
  const maxSectors = Math.max(1, Math.min(5, Math.floor(len / MIN_SECTOR_M)));
  const [sectors, setSectors] = useState(3);
  const nSec = Math.min(sectors, maxSectors);

  const mapW = width - layout.gutter * 2;
  const region = useMemo(() => regionFor(pts.length ? pts : [[0, 0]], mapW / MAP_H, 0.16), [pts, mapW]);
  const k = region.w / mapW;
  const ia = indexAt(cum, a);
  const ib = indexAt(cum, b);
  const part = pts.slice(ia, ib + 1);
  // Onde começa cada setor (para os pontos coloridos no mapa).
  const cuts = useMemo(() => {
    const out: Pt[] = [];
    for (let s = 1; s < nSec; s++) out.push(pts[indexAt(cum, a + (len * s) / nSec)]);
    return out;
  }, [pts, cum, a, len, nSec]);

  if (total < MIN_TRACK_M || pts.length < 5) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: top + 64, paddingHorizontal: layout.gutter }}>
        <View style={[styles.bar, { top: top + 10 }]}>
          <Back bg="transparent" />
          <T s={17} w="700">Criar pista</T>
          <View style={{ width: 44 }} />
        </View>
        <T s={22} w="800">Esta gravação é curta demais</T>
        <T s={15} lh={22} c={color.support} style={{ marginTop: 8 }}>
          Uma pista precisa de pelo menos {MIN_TRACK_M} m de percurso gravado, com os instantes de cada ponto.
        </T>
      </View>
    );
  }

  // Tocar no mapa move a partida ou a meta (a que estiver mais perto) para o ponto da volta mais perto do toque.
  const tapMap = (e: GestureResponderEvent) => {
    const x = region.x + e.nativeEvent.locationX * k;
    const y = region.y + e.nativeEvent.locationY * k;
    let best = 0;
    let bd = Infinity;
    pts.forEach((p, i) => {
      const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    const m = cum[best];
    if (Math.abs(m - a) <= Math.abs(m - b)) setA(Math.min(m, b - MIN_TRACK_M));
    else setB(Math.max(m, a + MIN_TRACK_M));
  };

  const save = () => {
    const t = createTrack(samples, ia, ib, { name, difficulty: diff, discipline: disc, sectors: nSec });
    pop();
    push({ name: "track", id: t.id });
  };

  const line = (p: Pt[]) => p.map((q) => `${q[0]},${q[1]}`).join(" ");
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: top + 64 }}>
      <View style={[styles.bar, { top: top + 10 }]}>
        <Back bg="transparent" />
        <T s={17} w="700">Criar pista</T>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView scrollEnabled={!dragging} contentContainerStyle={{ paddingHorizontal: layout.gutter, paddingBottom: 140 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)}>
          <T s={15} lh={21} c={color.support}>Escolhe o troço da volta que é a pista: arrasta as pegas na barra ou toca no mapa onde começa e onde acaba.</T>
        </Animated.View>

        <Animated.View entering={rise(1)} style={styles.map}>
          <Pressable onPress={tapMap} style={StyleSheet.absoluteFill} accessibilityLabel="Mapa da volta. Toca para mudar a partida ou a meta.">
            <MapTiles x={region.x} y={region.y} w={region.w} h={region.h} scale={mapW / region.w} veil={0.12} />
            <Svg width={mapW} height={MAP_H} viewBox={`${region.x} ${region.y} ${region.w} ${region.h}`} style={StyleSheet.absoluteFill} pointerEvents="none">
              <Polyline points={line(pts)} fill="none" stroke={color.bg} strokeWidth={8 * k} strokeLinejoin="round" strokeLinecap="round" />
              <Polyline points={line(pts)} fill="none" stroke="rgba(238,240,232,0.45)" strokeWidth={4 * k} strokeLinejoin="round" strokeLinecap="round" />
              <Polyline points={line(part)} fill="none" stroke={color.bg} strokeWidth={10 * k} strokeLinejoin="round" strokeLinecap="round" />
              <Polyline points={line(part)} fill="none" stroke={color.accent} strokeWidth={6 * k} strokeLinejoin="round" strokeLinecap="round" />
              {cuts.map((p, i) => (
                <Circle key={i} cx={p[0]} cy={p[1]} r={5 * k} fill={sectorColor(i + 1)} stroke={color.bg} strokeWidth={2 * k} />
              ))}
              <Circle cx={pts[ia][0]} cy={pts[ia][1]} r={9 * k} fill={color.bg} stroke={color.accent} strokeWidth={3.5 * k} />
              <Circle cx={pts[ib][0]} cy={pts[ib][1]} r={9 * k} fill={color.accent} stroke={color.bg} strokeWidth={3.5 * k} />
            </Svg>
          </Pressable>
          <MapAttribution style={{ position: "absolute", right: 8, bottom: 6 }} />
        </Animated.View>

        <Animated.View entering={rise(2)} style={{ marginTop: 18 }}>
          <RangeBar total={total} a={a} b={b} onChange={(x, y) => (setA(x), setB(y))} onDrag={setDragging} />
          <View style={styles.legend}>
            <T s={13} c={color.text2} num>Partida aos {fmt(a)}</T>
            <T s={15} w="800" num>{fmt(len)}</T>
            <T s={13} c={color.text2} num>Meta aos {fmt(b)}</T>
          </View>
        </Animated.View>

        <Animated.View entering={rise(3)} style={{ gap: 6, marginTop: 26 }}>
          <T s={13} w="600" c={color.text2}>Nome</T>
          <TextInput value={name} onChangeText={setName} placeholder="A minha pista" placeholderTextColor={color.text2} accessibilityLabel="Nome da pista" selectionColor={color.accent} style={styles.title} />
        </Animated.View>

        <Animated.View entering={rise(4)} style={{ gap: 10, marginTop: 24 }}>
          <T s={13} w="600" c={color.text2}>Dificuldade</T>
          <View style={styles.pills}>
            {(Object.keys(difficulty) as Difficulty[]).map((d) => (
              <Pill key={d} on={diff === d} onPress={() => setDiff(d)} accessibilityLabel={difficulty[d].short}>
                <DifficultyMark level={d} size={11} />
                <T s={14} w="600" c={diff === d ? color.onAccent : color.text}>{difficulty[d].short}</T>
              </Pill>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={rise(5)} style={{ gap: 10, marginTop: 24 }}>
          <T s={13} w="600" c={color.text2}>Tipo</T>
          <Seg value={disc} onChange={setDisc} bg={color.surface} options={[{ value: "Downhill", label: "Downhill" }, { value: "Enduro", label: "Enduro" }]} />
        </Animated.View>

        <Animated.View entering={rise(6)} style={{ gap: 10, marginTop: 24 }}>
          <T s={13} w="600" c={color.text2}>Setores</T>
          <View style={styles.pills}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pill key={n} label={String(n)} on={nSec === n} onPress={() => n <= maxSectors && setSectors(n)} />
            ))}
          </View>
          <T s={13} lh={18} c={color.text2}>
            Partes de igual distância, com pelo menos {MIN_SECTOR_M} m cada{maxSectors < 5 ? `: neste troço cabem até ${maxSectors}` : ""}. Cada passagem pelo início de um setor recomeça esse setor.
          </T>
        </Animated.View>
      </ScrollView>
      <View style={styles.footer}>
        <BigButton label="Criar pista" onPress={save} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", left: 12, right: 12, height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", zIndex: 2 },
  map: { height: MAP_H, borderRadius: 20, overflow: "hidden", backgroundColor: color.mapBg, marginTop: 16 },
  range: { height: 44, justifyContent: "center", marginHorizontal: 13 },
  rail: { position: "absolute", left: 0, right: 0, height: 6, borderRadius: 3, backgroundColor: color.surface3 },
  railOn: { position: "absolute", height: 6, borderRadius: 3, backgroundColor: color.accent },
  knob: { position: "absolute", width: 26, height: 26, marginLeft: -13, borderRadius: 13, backgroundColor: color.bg, borderWidth: 4, borderColor: color.accent },
  knobEnd: { backgroundColor: color.accent, borderColor: color.bg },
  legend: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
  title: { height: 50, borderBottomWidth: 2, borderBottomColor: color.accent, color: color.text, fontSize: 24, fontFamily: "Inter_800ExtraBold", padding: 0, outlineStyle: "none" } as object,
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  footer: { position: "absolute", left: layout.gutter, right: layout.gutter, bottom: 34 },
});
