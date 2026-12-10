import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { clock, num, rides, trackGround, tracks, type Track } from "../data/demo";
import { ME, distanceM } from "../data/terrain";
import { openDirections } from "../nav/directions";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color, difficulty, layout } from "../theme/tokens";
import { BigButton, Pill, Seg, ToggleRow, standard } from "../ui/Design";
import { DifficultyMark } from "../ui/DifficultyMark";
import { useTopInset } from "../ui/Screen";
import { Sheet } from "../ui/Sheet";
import { Tap } from "../ui/Tap";
import { TerrainMap, type MapHandle } from "../ui/TerrainMap";
import { Txt } from "../ui/Txt";

type Chip = "all" | "dh" | "en" | "hard" | "dry";
type Sort = "perto" | "rapidas" | "condicoes";

const groundTint = { Seco: color.success, Húmido: color.accent, Lama: color.mud } as const;
const groundFem = { Seco: "Seca", Húmido: "Húmida", Lama: "Lama" } as const;
const ZONES = 3;

const away = (t: Track) => distanceM(ME, { x: t.points[0][0], y: t.points[0][1] });
const sorters: Record<Sort, (a: Track, b: Track) => number> = {
  perto: (a, b) => away(a) - away(b),
  rapidas: (a, b) => (a.record?.time ?? 1e9) / a.lengthKm - (b.record?.time ?? 1e9) / b.lengthKm,
  condicoes: (a, b) => ["Seco", "Húmido", "Lama"].indexOf(trackGround(a)) - ["Seco", "Húmido", "Lama"].indexOf(trackGround(b)),
};

function matches(t: Track, chip: Chip) {
  if (chip === "dh") return t.discipline === "Downhill";
  if (chip === "en") return t.discipline === "Enduro";
  if (chip === "hard") return difficulty[t.difficulty].rank >= 3;
  if (chip === "dry") return trackGround(t) === "Seco";
  return true;
}

/**
 * Ficha flutuante da pista escolhida, por cima da barra de baixo.
 * Quatro números, o relato mais recente e duas ações.
 */
function TrackCard({ track, onClose }: { track: Track; onClose: () => void }) {
  const { push } = useNav();
  const ground = trackGround(track);
  const report = track.reports.find((r) => r.fresh && r.kind !== "ok");
  const reportText = report
    ? `${report.kind === "tree" ? "Árvore caída" : report.kind === "mud" ? "Lama" : "Pedras soltas"} no setor ${report.sector + 1} · ${report.ago}`
    : null;
  return (
    <Animated.View key={track.id} entering={FadeInDown.duration(460).easing(designEase)} exiting={FadeOut.duration(180)} style={styles.card}>
      <View style={styles.grabber} />
      <View style={styles.cardHead}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.inline}>
            <DifficultyMark level={track.difficulty} size={14} />
            <Txt style={styles.cardTitle} numberOfLines={1}>{track.name}</Txt>
          </View>
          <Txt style={styles.cardSub}>
            {difficulty[track.difficulty].short} · {track.discipline === "Downhill" ? "DH" : "Enduro"} · {track.zone}
          </Txt>
        </View>
        <Tap onPress={onClose} scaleTo={0.92} hitSlop={8} accessibilityLabel="Fechar" style={styles.close}>
          <Svg width={12} height={12} viewBox="0 0 12 12">
            <Path d="M2 2l8 8M10 2l-8 8" stroke={color.support} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </Tap>
      </View>
      <View style={styles.stats}>
        {[
          [`${num(track.lengthKm)} km`, "Distância", color.text],
          [`−${track.dropM} m`, "Desnível", color.text],
          [track.record ? clock(track.record.time, true) : "—", "Recorde", track.record ? color.text : color.text2],
          [groundFem[ground], "Hoje", groundTint[ground]],
        ].map(([v, l, tint]) => (
          <View key={l} style={styles.stat}>
            <Txt tabular style={[styles.statValue, { color: tint }]} numberOfLines={1}>{v}</Txt>
            <Txt style={styles.statLabel}>{l}</Txt>
          </View>
        ))}
      </View>
      {reportText && (
        <View style={styles.report}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 3 2 20h20z" />
            <Path d="M12 10v4M12 17h.01" />
          </Svg>
          <Txt style={styles.reportText} numberOfLines={1}>{reportText}</Txt>
        </View>
      )}
      <View style={styles.actions}>
        <BigButton label="Ver pista" height={52} onPress={() => push({ name: "track", id: track.id })} style={{ flex: 1 }} />
        <BigButton
          label="Direções"
          kind="secondary"
          height={52}
          onPress={() => openDirections(track.points[0][0], track.points[0][1])}
          style={{ flex: 1 }}
          icon={
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={color.text} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M12 2 22 12 12 22 2 12z" />
              <Path d="M9 14v-3h5M12 9l2 2-2 2" />
            </Svg>
          }
        />
      </View>
    </Animated.View>
  );
}

export function ExploreScreen() {
  const { focusTrack, setFocusTrack } = useNav();
  const top = useTopInset();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const map = useRef<MapHandle>(null);

  const [chip, setChip] = useState<Chip>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(tracks[0].id);
  const [cardOpen, setCardOpen] = useState(true);
  const [filters, setFilters] = useState(false);
  const [sort, setSort] = useState<Sort>("perto");
  const [mine, setMine] = useState(false);
  const [closed, setClosed] = useState(false);
  const [centred, setCentred] = useState(false);

  const ridden = useMemo(() => new Set(rides.map((r) => r.trackId)), []);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks
      .filter((t) => matches(t, chip))
      .filter((t) => !mine || ridden.has(t.id))
      .filter((t) => !q || t.name.toLowerCase().includes(q) || t.zone.toLowerCase().includes(q))
      .sort(sorters[sort]);
  }, [chip, query, mine, ridden, sort]);

  const tabBarTop = Math.max(insets.bottom, 12) + layout.tabBarBottom - 18 + layout.tabBarHeight;
  const cardBottom = tabBarTop + 12;
  const cardH = 300;
  const current = tracks.find((t) => t.id === selected) ?? null;
  const showCard = cardOpen && current !== null && visible.some((t) => t.id === current.id);

  const select = (id: string) => {
    setSelected(id);
    setCardOpen(true);
    setCentred(false);
    const t = tracks.find((x) => x.id === id);
    if (t) map.current?.focus(t, cardBottom + cardH);
  };

  // Vindo de outro ecrã com uma pista pedida (ex.: Início → Explorar).
  useEffect(() => {
    if (focusTrack) {
      select(focusTrack);
      setFocusTrack(null);
    }
  }, [focusTrack]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ao abrir, a câmara enquadra a pista escolhida acima da ficha.
  useEffect(() => {
    const t = setTimeout(() => current && map.current?.focus(current, cardBottom + cardH), 60);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={styles.fill}>
      <TerrainMap
        ref={map}
        tracks={visible}
        selected={showCard ? selected : null}
        onSelect={select}
        width={width}
        height={height}
        viewport={{ top: top + 150, bottom: showCard ? cardBottom + cardH : cardBottom + 50 }}
      />

      {/* Pesquisa e filtros. */}
      <Animated.View entering={rise(0)} style={[styles.searchRow, { top: top + 10 }]}>
        <View style={styles.search}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color.text2} strokeWidth={2} strokeLinecap="round">
            <Circle cx={11} cy={11} r={7} />
            <Path d="M20 20l-4-4" />
          </Svg>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Pistas, zonas, riders"
            placeholderTextColor={color.text2}
            style={styles.input}
            returnKeyType="search"
            accessibilityLabel="Procurar pistas, zonas ou riders"
          />
        </View>
        <Tap onPress={() => setFilters(true)} scaleTo={0.94} accessibilityLabel="Filtros" style={styles.round48}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color.text} strokeWidth={1.8} strokeLinecap="round">
            <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
            <Circle cx={16} cy={7} r={2} />
            <Circle cx={10} cy={17} r={2} />
          </Svg>
        </Tap>
      </Animated.View>

      <Animated.View entering={rise(2)} style={[styles.chipsWrap, { top: top + 68 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Pill label="Todas" on={chip === "all"} onPress={() => setChip("all")} />
        <Pill label="DH" on={chip === "dh"} onPress={() => setChip("dh")} />
        <Pill label="Enduro" on={chip === "en"} onPress={() => setChip("en")} />
        <Pill on={chip === "hard"} onPress={() => setChip("hard")} accessibilityLabel="Só difíceis">
          <DifficultyMark level="verde" size={8} />
          <DifficultyMark level="azul" size={8} />
          <DifficultyMark level="vermelha" size={8} />
          <DifficultyMark level="preta" size={8} />
        </Pill>
        <Pill label="Secas" on={chip === "dry"} onPress={() => setChip("dry")} />
        </ScrollView>
      </Animated.View>

      <View style={[styles.countRow, { top: top + 114 }]} pointerEvents="none">
        <Txt tabular style={styles.count}>
          {visible.length} {visible.length === 1 ? "pista" : "pistas"} · {ZONES} zonas
        </Txt>
        <Txt style={styles.demo}>DEMO</Txt>
      </View>

      <Tap
        onPress={() => {
          setCentred(true);
          map.current?.locate();
        }}
        scaleTo={0.92}
        accessibilityLabel="Centrar na minha posição"
        style={[styles.round44, { top: Math.min(height * 0.45, 376) }]}
      >
        <Svg width={20} height={20} viewBox="0 0 24 24" fill={centred ? color.text : "none"} stroke={color.text} strokeWidth={1.6} strokeLinejoin="round">
          <Path d="M21 3 3 10.5l7.5 3 3 7.5z" />
        </Svg>
      </Tap>

      {/* Ficha da pista ou, fechada, uma pílula para a voltar a abrir. */}
      <View pointerEvents="box-none" style={[styles.cardWrap, { bottom: cardBottom }]}>
        {showCard && current ? (
          <TrackCard track={current} onClose={() => setCardOpen(false)} />
        ) : (
          current &&
          visible.some((t) => t.id === current.id) && (
            <Animated.View entering={FadeInDown.delay(150).duration(400).easing(designEase)} exiting={FadeOut.duration(120)} style={{ alignItems: "center" }}>
              <Tap onPress={() => select(current.id)} scaleTo={0.96} style={styles.reopen} accessibilityLabel={`Abrir ${current.name}`}>
                <DifficultyMark level={current.difficulty} />
                <Txt style={styles.reopenText}>{current.name}</Txt>
              </Tap>
            </Animated.View>
          )
        )}
      </View>

      <Sheet visible={filters} onClose={() => setFilters(false)}>
        <View style={styles.sheetHead}>
          <Txt style={styles.sheetTitle}>Filtros</Txt>
          <Tap
            onPress={() => {
              setChip("all");
              setSort("perto");
              setMine(false);
              setClosed(false);
            }}
            scaleTo={0.94}
            hitSlop={10}
          >
            <Txt style={styles.clear}>Limpar</Txt>
          </Tap>
        </View>
        <Txt style={styles.sheetLabel}>Ordenar por</Txt>
        <Seg
          value={sort}
          onChange={setSort}
          style={{ marginTop: 10 }}
          options={[
            { value: "perto", label: "Perto" },
            { value: "rapidas", label: "Rápidas" },
            { value: "condicoes", label: "Condições" },
          ]}
        />
        <View style={{ marginTop: 10 }}>
          <ToggleRow label="Só pistas onde tenho tempo" on={mine} onChange={setMine} />
          <ToggleRow label="Mostrar pistas fechadas" on={closed} onChange={setClosed} last />
        </View>
        <BigButton label={`Ver ${visible.length} ${visible.length === 1 ? "pista" : "pistas"}`} onPress={() => setFilters(false)} style={{ marginTop: 14 }} />
      </Sheet>
    </View>
  );
}

/** Interruptor antigo, ainda usado no ecrã Gravar até ser refeito. */
export function Switch({ on }: { on: boolean }) {
  const x = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    x.value = withSpring(on ? 1 : 0, standard);
  }, [on, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 20 }] }));
  const track = useAnimatedStyle(() => ({ backgroundColor: withTiming(x.value > 0.5 ? color.accent : "#2B352E") }));
  return (
    <Animated.View style={[styles.switch, track]}>
      <Animated.View style={[styles.knob, knob]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.mapBg },
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  searchRow: { position: "absolute", left: layout.gutter, right: layout.gutter, flexDirection: "row", gap: 8 },
  search: { flex: 1, height: 48, borderRadius: 24, backgroundColor: color.surface, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16 },
  input: { flex: 1, minWidth: 0, height: 48, color: color.text, fontSize: 16, fontFamily: "Inter_500Medium", outlineStyle: "none" } as object,
  round48: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
  chipsWrap: { position: "absolute", left: 0, right: 0 },
  chips: { flexDirection: "row", gap: 8, paddingHorizontal: layout.gutter },
  countRow: { position: "absolute", left: layout.gutter, right: layout.gutter, flexDirection: "row", justifyContent: "space-between" },
  count: { fontSize: 12, lineHeight: 15, fontWeight: "600", color: color.support, textShadowColor: color.bg, textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
  demo: { fontSize: 10, lineHeight: 15, letterSpacing: 0.6, color: color.text2 },
  round44: { position: "absolute", right: layout.gutter, width: 44, height: 44, borderRadius: 22, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
  cardWrap: { position: "absolute", left: 8, right: 8 },
  card: { borderRadius: 28, backgroundColor: color.surface, paddingTop: 8, paddingHorizontal: 18, paddingBottom: 18 },
  grabber: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: "#333E36", marginBottom: 12 },
  cardHead: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  cardTitle: { fontSize: 22, lineHeight: 27, fontWeight: "700", letterSpacing: -0.44, flexShrink: 1 },
  cardSub: { fontSize: 14, lineHeight: 18, color: color.text2 },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.surface3, alignItems: "center", justifyContent: "center" },
  stats: { flexDirection: "row", gap: 8, marginTop: 18 },
  stat: { flex: 1, gap: 2 },
  statValue: { fontSize: 19, lineHeight: 23, fontWeight: "700", letterSpacing: -0.38 },
  statLabel: { fontSize: 12, lineHeight: 15, color: color.text2 },
  report: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: color.surface3 },
  reportText: { fontSize: 14, lineHeight: 18, color: color.support, flex: 1 },
  actions: { flexDirection: "row", gap: 10, marginTop: 16 },
  reopen: { height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: color.surface, flexDirection: "row", alignItems: "center", gap: 8 },
  reopenText: { fontSize: 15, lineHeight: 19, fontWeight: "600" },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sheetTitle: { fontSize: 22, lineHeight: 27, fontWeight: "800", letterSpacing: -0.44 },
  clear: { fontSize: 15, lineHeight: 19, fontWeight: "600", color: color.accent, paddingVertical: 8 },
  sheetLabel: { fontSize: 13, lineHeight: 17, fontWeight: "600", color: color.text2, marginTop: 18 },
  switch: { width: 51, height: 31, borderRadius: 16, padding: 2 },
  knob: { width: 27, height: 27, borderRadius: 14, backgroundColor: color.text },
});
