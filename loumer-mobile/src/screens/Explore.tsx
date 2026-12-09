import { useEffect, useMemo, useRef, useState } from "react";
import { Linking, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeOut,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { clock, num, tracks, type Track } from "../data/demo";
import { ME, distanceM, toLatLon } from "../data/terrain";
import { useNav } from "../nav/nav";
import { spring } from "../theme/motion";
import { haptic } from "../theme/haptics";
import { color, difficulty, layout, radius, space, type Difficulty } from "../theme/tokens";
import { Button, IconButton } from "../ui/Button";
import { Badge, Chip, DemoTag, DifficultyDot, Segmented } from "../ui/Controls";
import { Glass } from "../ui/Glass";
import { Icon } from "../ui/Icon";
import { useTopInset } from "../ui/Screen";
import { Sheet } from "../ui/Sheet";
import { Tap } from "../ui/Tap";
import { TerrainMap, type MapHandle } from "../ui/TerrainMap";
import { TrackTile } from "../ui/Trace";
import { Txt } from "../ui/Txt";

type Snap = "peek" | "card" | "full";

/** Distância até ti, curta: "350 m" ou "1,2 km". */
function away(track: Track) {
  const m = distanceM(ME, { x: track.points[0][0], y: track.points[0][1] });
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${num(m / 1000)} km`;
}

/** Abre a app de mapas do telemóvel com o caminho até à partida da pista. */
function directions(track: Track) {
  const { lat, lon } = toLatLon(track.points[0][0], track.points[0][1]);
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(5)},${lon.toFixed(5)}`);
}

/**
 * Ficha curta da pista escolhida. Só o essencial para decidir: dificuldade, números,
 * condições e o caminho até lá. O resto (setores, classificação) está na página da pista.
 */
function TrailPreview({ track, onClose, onOpen }: { track: Track; onClose: () => void; onOpen: () => void }) {
  const d = difficulty[track.difficulty];
  const report = track.reports.find((r) => r.fresh);
  const grade = Math.round((track.dropM / (track.lengthKm * 1000)) * 100);
  return (
    <Animated.View key={track.id} entering={FadeInDown.duration(320)} exiting={FadeOut.duration(120)} style={{ gap: space.md }}>
      <View style={styles.previewHead}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.inline}>
            <DifficultyDot tint={d.color} />
            <Txt variant="footnote" tone="text2">
              {d.label} · {track.discipline} · a {away(track)}
            </Txt>
          </View>
          <Txt variant="title1">{track.name}</Txt>
        </View>
        <IconButton icon="close" label="Fechar pista" onPress={onClose} size={34} background={color.surface2} />
      </View>

      <View style={styles.statsRow}>
        {[
          { label: "Distância", value: `${num(track.lengthKm)} km` },
          { label: "Desnível", value: `−${track.dropM} m` },
          { label: "Inclinação", value: `${grade}%` },
          { label: "Recorde", value: clock(track.record.time, true) },
        ].map((m, i) => (
          <View key={m.label} style={[styles.stat, i > 0 ? styles.statLine : { paddingLeft: 0 }]}>
            <Txt variant="caption" tone="text2">{m.label}</Txt>
            <Txt variant="headline" tabular>{m.value}</Txt>
          </View>
        ))}
      </View>

      {report ? (
        <View style={styles.report}>
          <Icon name={report.kind === "tree" ? "tree" : report.kind === "rock" ? "rock" : "alert"} size={18} tint={color.warning} />
          <Txt variant="footnote" style={{ flex: 1 }} numberOfLines={2}>
            <Txt variant="footnote" style={{ fontWeight: "700" }}>Setor {report.sector + 1} · {report.ago}. </Txt>
            {report.text}
          </Txt>
        </View>
      ) : (
        <View style={styles.calm}>
          <Icon name="check" size={16} tint={color.text2} strokeWidth={2.2} />
          <Txt variant="footnote" tone="text2">Sem relatos nos últimos 7 dias</Txt>
        </View>
      )}

      <View style={styles.inline}>
        <Button label="Ver pista" icon="chevronRight" onPress={onOpen} style={{ flex: 1 }} />
        <Button label="Direções" icon="distance" variant="secondary" onPress={() => directions(track)} style={{ flex: 1 }} />
      </View>
    </Animated.View>
  );
}

function TrailRow({ track, onPress, selected }: { track: Track; onPress: () => void; selected: boolean }) {
  const d = difficulty[track.difficulty];
  const fresh = track.reports.some((r) => r.fresh);
  return (
    <Tap onPress={onPress} style={[styles.row, selected && { backgroundColor: color.surface2 }]} scaleTo={0.98}>
      <TrackTile points={track.points} width={60} height={60} radius={radius.sm} animate={false} pins={false} tint={d.color} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.inline}>
          <Txt variant="headline" style={{ flexShrink: 1 }} numberOfLines={1}>{track.name}</Txt>
          {fresh && <View style={styles.freshDot} accessibilityLabel="Relato recente" />}
        </View>
        <View style={styles.inline}>
          <DifficultyDot tint={d.color} size={8} />
          <Txt variant="footnote" tone="text2" tabular numberOfLines={1}>
            {d.short} · {num(track.lengthKm)} km · −{track.dropM} m
          </Txt>
        </View>
      </View>
      <View style={{ alignItems: "flex-end", gap: 2 }}>
        <Txt variant="footnote" tabular style={{ fontWeight: "600" }}>{away(track)}</Txt>
        <Txt variant="caption" tone="text3" tabular>{track.riders} riders</Txt>
      </View>
    </Tap>
  );
}

type Sort = "perto" | "dificuldade" | "populares";
const sorters: Record<Sort, (a: Track, b: Track) => number> = {
  perto: (a, b) => distanceM(ME, { x: a.points[0][0], y: a.points[0][1] }) - distanceM(ME, { x: b.points[0][0], y: b.points[0][1] }),
  dificuldade: (a, b) => difficulty[a.difficulty].rank - difficulty[b.difficulty].rank,
  populares: (a, b) => b.riders - a.riders,
};

export function ExploreScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const top = useTopInset();
  const { push, focusTrack, setFocusTrack } = useNav();
  const map = useRef<MapHandle>(null);

  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [levels, setLevels] = useState<Difficulty[]>([]);
  const [discipline, setDiscipline] = useState<"todas" | "Downhill" | "Enduro">("todas");
  const [onlyReports, setOnlyReports] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [snap, setSnap] = useState<Snap>("peek");
  const [sort, setSort] = useState<Sort>("perto");

  const visible = useMemo(
    () =>
      tracks.filter(
        (t) =>
          (!levels.length || levels.includes(t.difficulty)) &&
          (discipline === "todas" || t.discipline === discipline) &&
          (!onlyReports || t.reports.some((r) => r.fresh)) &&
          t.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [levels, discipline, onlyReports, query],
  );
  const sorted = useMemo(() => [...visible].sort(sorters[sort]), [visible, sort]);
  const current = visible.find((t) => t.id === selected) ?? null;

  /* Folha com três posições: espreitar, ficha da pista e lista completa. */
  const bottomPad = Math.max(insets.bottom, 8) + layout.tabBarHeight + 18;
  const heights: Record<Snap, number> = {
    peek: bottomPad + 92,
    card: bottomPad + 300,
    full: height - top - 70,
  };
  const h = useSharedValue(heights.peek);
  const startH = useSharedValue(0);
  useEffect(() => {
    h.value = withSpring(heights[snap], spring.smooth);
  }, [snap, height]); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (next: Snap) => {
    if (next !== snap) haptic.light();
    setSnap(next);
  };

  const select = (id: string | null) => {
    setSelected(id);
    if (id) {
      const t = tracks.find((x) => x.id === id);
      if (t) map.current?.focus(t, heights.card);
      goTo("card");
    } else {
      goTo("peek");
      map.current?.fitAll(visible);
    }
  };

  useEffect(() => {
    if (focusTrack) {
      const id = focusTrack;
      setFocusTrack(null);
      setTimeout(() => select(id), 350);
    }
  }, [focusTrack]); // eslint-disable-line react-hooks/exhaustive-deps

  const drag = Gesture.Pan()
    .onStart(() => {
      startH.value = h.value;
    })
    .onChange((e) => {
      h.value = Math.max(heights.peek - 30, Math.min(heights.full + 20, startH.value - e.translationY));
    })
    .onEnd((e) => {
      const v = -e.velocityY;
      const options: Snap[] = current ? ["peek", "card", "full"] : ["peek", "full"];
      const projected = h.value + v * 0.18;
      let best: Snap = options[0];
      for (const o of options) if (Math.abs(heights[o] - projected) < Math.abs(heights[best] - projected)) best = o;
      runOnJS(goTo)(best);
      h.value = withSpring(heights[best], { ...spring.smooth, velocity: v });
    });

  const sheetStyle = useAnimatedStyle(() => ({ height: h.value }));
  const controlsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.min(h.value, heights.card) }],
    opacity: interpolate(h.value, [heights.card, heights.card + 120], [1, 0], Extrapolation.CLAMP),
  }));

  const levelToggle = (l: Difficulty) =>
    setLevels((cur) => (cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l]));
  const activeFilters = levels.length + (discipline !== "todas" ? 1 : 0) + (onlyReports ? 1 : 0);

  return (
    <View style={styles.fill}>
      <TerrainMap
        ref={map}
        tracks={visible}
        selected={selected}
        onSelect={(id) => select(id)}
        width={width}
        height={height}
        viewport={{ top: top + 110, bottom: current ? heights.card : heights.peek }}
      />

      {/* Pesquisa e filtros por cima do mapa. */}
      <View style={[styles.top, { paddingTop: top + 6 }]} pointerEvents="box-none">
        <View style={styles.searchRow}>
          <Glass style={styles.search} intensity={50}>
            <Icon name="search" size={18} tint={color.text2} strokeWidth={2} />
            <TextInput
              value={query}
              onChangeText={(v) => {
                setQuery(v);
                if (v && snap !== "full") goTo("full");
              }}
              placeholder="Procurar pistas"
              placeholderTextColor={color.text3}
              style={styles.input}
              returnKeyType="search"
              accessibilityLabel="Procurar pistas"
            />
            {query.length > 0 && (
              <Tap onPress={() => setQuery("")} feedback="select" hitSlop={8} accessibilityLabel="Limpar pesquisa">
                <Icon name="close" size={16} tint={color.text2} strokeWidth={2.2} />
              </Tap>
            )}
          </Glass>
          <View>
            <IconButton icon="sliders" label="Filtros" onPress={() => setFiltersOpen(true)} size={46} />
            {activeFilters > 0 && (
              <Animated.View entering={FadeIn} style={styles.filterCount}>
                <Txt variant="caption" style={{ color: color.onAccent, fontSize: 10 }}>{activeFilters}</Txt>
              </Animated.View>
            )}
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {(Object.keys(difficulty) as Difficulty[]).map((l) => (
            <Chip key={l} label={difficulty[l].short} dot={difficulty[l].color} selected={levels.includes(l)} onPress={() => levelToggle(l)} />
          ))}
          <Chip label="Relatos recentes" icon="alert" selected={onlyReports} onPress={() => setOnlyReports((v) => !v)} />
        </ScrollView>
      </View>

      {/* Controlos do mapa: sobem com a folha. */}
      <Animated.View style={[styles.mapControls, { bottom: 12 }, controlsStyle]} pointerEvents="box-none">
        <IconButton icon="map" label="Ver todas as pistas" onPress={() => { select(null); }} />
        <IconButton icon="locate" label="Centrar na minha posição" onPress={() => map.current?.locate()} tint={color.accent} />
      </Animated.View>

      {/* Folha inferior. */}
      <Animated.View style={[styles.sheet, sheetStyle]}>
        <GestureDetector gesture={drag}>
          <View style={styles.sheetHead}>
            <View style={styles.handle} />
            {!current || snap === "full" ? (
              <View style={styles.peekRow}>
                <View style={{ flex: 1 }}>
                  <Txt variant="title3">{visible.length} pistas em Braga</Txt>
                  <Txt variant="footnote" tone="text2">
                    {visible.filter((t) => t.reports.some((r) => r.fresh)).length} com relatos recentes · demonstração
                  </Txt>
                </View>
                <Tap onPress={() => goTo(snap === "full" ? (current ? "card" : "peek") : "full")} style={styles.listToggle} feedback="select">
                  <Icon name={snap === "full" ? "map" : "list"} size={16} tint={color.text} strokeWidth={2} />
                  <Txt variant="footnote" style={{ fontWeight: "600" }}>{snap === "full" ? "Mapa" : "Lista"}</Txt>
                </Tap>
              </View>
            ) : null}
          </View>
        </GestureDetector>
        <View style={{ flex: 1, paddingHorizontal: layout.gutter }}>
          {snap === "full" ? (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: bottomPad }}>
              {visible.length > 1 && (
                <View style={{ marginBottom: 6 }}>
                  <Segmented
                    value={sort}
                    onChange={setSort}
                    options={[
                      { value: "perto", label: "Perto de ti" },
                      { value: "dificuldade", label: "Dificuldade" },
                      { value: "populares", label: "Populares" },
                    ]}
                  />
                </View>
              )}
              {sorted.map((t, i) => (
                <Animated.View key={t.id} entering={FadeInDown.delay(i * 40).duration(260)}>
                  <TrailRow track={t} selected={t.id === selected} onPress={() => select(t.id)} />
                </Animated.View>
              ))}
              {!visible.length && (
                <View style={styles.empty}>
                  <Icon name="search" size={28} tint={color.text3} />
                  <Txt variant="headline">Sem pistas com estes filtros</Txt>
                  <Button label="Limpar filtros" variant="secondary" size="sm" onPress={() => { setLevels([]); setDiscipline("todas"); setOnlyReports(false); setQuery(""); }} />
                </View>
              )}
            </ScrollView>
          ) : current ? (
            <TrailPreview
              track={current}
              onClose={() => select(null)}
              onOpen={() => push({ name: "track", id: current.id })}
            />
          ) : null}
        </View>
      </Animated.View>

      <Sheet visible={filtersOpen} onClose={() => setFiltersOpen(false)}>
        <View style={{ gap: space.lg }}>
          <View style={styles.previewHead}>
            <Txt variant="title2">Filtros</Txt>
            <DemoTag />
          </View>
          <View style={{ gap: 10 }}>
            <Txt variant="subhead" tone="text2">Dificuldade</Txt>
            <View style={styles.wrapChips}>
              {(Object.keys(difficulty) as Difficulty[]).map((l) => (
                <Chip key={l} label={difficulty[l].label} dot={difficulty[l].color} selected={levels.includes(l)} onPress={() => levelToggle(l)} />
              ))}
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <Txt variant="subhead" tone="text2">Disciplina</Txt>
            <Segmented
              value={discipline}
              onChange={setDiscipline}
              options={[
                { value: "todas", label: "Todas" },
                { value: "Downhill", label: "Downhill" },
                { value: "Enduro", label: "Enduro" },
              ]}
            />
          </View>
          <Tap onPress={() => setOnlyReports((v) => !v)} style={styles.toggleRow} feedback="select" accessibilityRole="switch" accessibilityState={{ checked: onlyReports }}>
            <View style={{ flex: 1 }}>
              <Txt variant="headline">Só com relatos recentes</Txt>
              <Txt variant="footnote" tone="text2">Árvores caídas, lama ou obras nos últimos 7 dias</Txt>
            </View>
            <Switch on={onlyReports} />
          </Tap>
          <Button label={`Mostrar ${visible.length} pistas`} size="lg" onPress={() => { setFiltersOpen(false); map.current?.fitAll(visible); }} />
        </View>
      </Sheet>
    </View>
  );
}

export function Switch({ on }: { on: boolean }) {
  const x = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    x.value = withSpring(on ? 1 : 0, spring.snappy);
  }, [on, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 20 }] }));
  const track = useAnimatedStyle(() => ({ backgroundColor: x.value > 0.5 ? color.success : color.surface3 }));
  return (
    <Animated.View style={[styles.switch, track]}>
      <Animated.View style={[styles.knob, knob]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.mapBg },
  top: { position: "absolute", left: 0, right: 0, top: 0, gap: 10 },
  searchRow: { flexDirection: "row", gap: 10, paddingHorizontal: layout.gutter - 4 },
  search: { flex: 1, height: 46, borderRadius: 23, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  input: { flex: 1, color: color.text, fontSize: 16, height: 46, outlineStyle: "none" } as object,
  filterCount: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: color.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  chips: { gap: 8, paddingHorizontal: layout.gutter - 4 },
  mapControls: { position: "absolute", right: 14, gap: 10, alignItems: "flex-end", marginBottom: 0 },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: color.bgRaised,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.hairlineStrong,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 20,
    overflow: "hidden",
  },
  sheetHead: { paddingTop: 8, paddingHorizontal: layout.gutter, paddingBottom: 12 },
  handle: { alignSelf: "center", width: 38, height: 5, borderRadius: 3, backgroundColor: color.surface3, marginBottom: 12 },
  peekRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  listToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: color.surface2,
  },
  previewHead: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  statsRow: { flexDirection: "row" },
  stat: { flex: 1, gap: 2, paddingLeft: 12 },
  statLine: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: color.hairlineStrong },
  report: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.lg, backgroundColor: color.warningSoft },
  calm: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, padding: 8, borderRadius: radius.lg },
  freshDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.warning },
  empty: { alignItems: "center", gap: 10, paddingVertical: 40 },
  wrapChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  switch: { width: 50, height: 30, borderRadius: 15, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#fff" },
});
