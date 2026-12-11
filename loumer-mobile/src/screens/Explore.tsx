import { useEffect, useMemo, useRef, useState } from "react";
import { LiquidGlass } from "../ui/LiquidGlass";
import { Platform, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { clock, num, rides, trackGround, tracks, type Track } from "../data/demo";
import { ME, distanceM } from "../data/terrain";
import { openDirections } from "../nav/directions";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color, difficulty, layout, type Difficulty } from "../theme/tokens";
import { BigButton, Pill, Seg, ToggleRow, standard } from "../ui/Design";
import { DifficultyMark } from "../ui/DifficultyMark";
import { useTopInset } from "../ui/Screen";
import { Sheet } from "../ui/Sheet";
import { Tap } from "../ui/Tap";
import { TerrainMap, type MapHandle } from "../ui/TerrainMap";
import { askPosition, usePosition } from "../state/position";
import { toggleMapStyle, useMapStyle } from "../state/mapStyle";
import { useMyRides } from "../state/myRides";
import { useTracksVersion } from "../state/userTracks";
import { FRESH_MS, reportsFor, useReports } from "../state/reports";
import { Txt } from "../ui/Txt";

type Chip = "all" | "dh" | "en" | Difficulty;
type Sort = "perto" | "rapidas" | "condicoes";

const groundTint = { Seco: color.success, Húmido: color.accent, Lama: color.mud } as const;
const groundFem = { Seco: "Seca", Húmido: "Húmida", Lama: "Lama" } as const;

// A tua posição (real no telemóvel com permissão; senão a de demonstração).
let me: { x: number; y: number } = ME;
const away = (t: Track) => distanceM(me, { x: t.points[0][0], y: t.points[0][1] });
const sorters: Record<Sort, (a: Track, b: Track) => number> = {
  perto: (a, b) => away(a) - away(b),
  rapidas: (a, b) => (a.record?.time ?? 1e9) / a.lengthKm - (b.record?.time ?? 1e9) / b.lengthKm,
  condicoes: (a, b) => ["Seco", "Húmido", "Lama"].indexOf(trackGround(a)) - ["Seco", "Húmido", "Lama"].indexOf(trackGround(b)),
};

function matches(t: Track, chip: Chip) {
  if (chip === "dh") return t.discipline === "Downhill";
  if (chip === "en") return t.discipline === "Enduro";
  if (chip === "all") return true;
  return t.difficulty === chip;
}

/**
 * Ficha flutuante da pista escolhida, por cima da barra de baixo.
 * Quatro números, o relato mais recente e duas ações.
 */
function TrackCard({ track, onClose }: { track: Track; onClose: () => void }) {
  const { push } = useNav();
  // O teu relato de há menos de 2 dias manda; sem ele, numa pista tua não há estado (nas de exemplo, o do exemplo).
  const fresh = reportsFor(useReports(), track.id).find((r) => Date.now() - r.at < FRESH_MS);
  const ground = fresh?.ground ?? (track.mine ? null : trackGround(track));
  const report = track.reports.find((r) => r.fresh && r.kind !== "ok");
  const reportText = report
    ? `${report.kind === "tree" ? "Árvore caída" : report.kind === "mud" ? "Lama" : "Pedras soltas"} no setor ${report.sector + 1} · ${report.ago}`
    : null;
  return (
    <Animated.View key={track.id} entering={FadeInDown.duration(460).easing(designEase)} exiting={FadeOut.duration(180)}>
      <LiquidGlass radius={28} tint="rgba(22,29,24,0.38)" style={styles.card}>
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
          ground ? [groundFem[ground], fresh ? "O teu relato" : "Hoje", groundTint[ground]] : ["—", "Sem relato", color.text2],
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
          style={{ flex: 1, backgroundColor: "rgba(238,240,232,0.10)" }}
          icon={
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={color.text} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M12 2 22 12 12 22 2 12z" />
              <Path d="M9 14v-3h5M12 9l2 2-2 2" />
            </Svg>
          }
        />
      </View>
      </LiquidGlass>
    </Animated.View>
  );
}

export function ExploreScreen() {
  const { focusTrack, setFocusTrack } = useNav();
  const top = useTopInset();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const map = useRef<MapHandle>(null);
  const here = usePosition();
  me = here;
  const wantLocate = useRef(false);
  useEffect(() => {
    if (!wantLocate.current || here.demo) return;
    wantLocate.current = false;
    setCentred(true);
    map.current?.locate();
  }, [here.demo, here.x, here.y]);

  const [chip, setChip] = useState<Chip>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(tracks[0].id);
  const [cardOpen, setCardOpen] = useState(true);
  const [filters, setFilters] = useState(false);
  const [sort, setSort] = useState<Sort>("perto");
  const [mine, setMine] = useState(false);
  const [closed, setClosed] = useState(false);
  const [centred, setCentred] = useState(false);
  const mapStyle = useMapStyle();

  const tv = useTracksVersion();
  const myRides = useMyRides();
  // Pistas que já desceste: as das descidas de exemplo e as das tuas gravações.
  const ridden = useMemo(() => new Set([...rides.map((r) => r.trackId), ...myRides.flatMap((r) => r.runs.map((x) => x.trackId))]), [myRides]);
  const zones = useMemo(() => new Set(tracks.map((t) => t.zone)).size, [tv]); // eslint-disable-line react-hooks/exhaustive-deps
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks
      .filter((t) => matches(t, chip))
      .filter((t) => !mine || ridden.has(t.id))
      .filter((t) => !q || t.name.toLowerCase().includes(q) || t.zone.toLowerCase().includes(q))
      .sort(sorters[sort]);
  }, [chip, query, mine, ridden, sort, tv]);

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
        me={here.demo && Platform.OS !== "web" ? undefined : here}
      />

      {/* Pesquisa e filtros. */}
      <Animated.View entering={rise(0)} style={[styles.searchRow, { top: top + 10 }]}>
        <LiquidGlass radius={24} tint="rgba(22,29,24,0.38)" style={styles.search}>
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
        </LiquidGlass>
        <Tap onPress={() => setFilters(true)} scaleTo={0.94} accessibilityLabel="Filtros">
          <LiquidGlass radius={24} tint="rgba(22,29,24,0.38)" style={styles.round48}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color.text} strokeWidth={1.8} strokeLinecap="round">
              <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <Circle cx={16} cy={7} r={2} />
              <Circle cx={10} cy={17} r={2} />
            </Svg>
          </LiquidGlass>
        </Tap>
      </Animated.View>

      <Animated.View entering={rise(2)} style={[styles.chipsWrap, { top: top + 68 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Pill label="Todas" on={chip === "all"} onPress={() => setChip("all")} />
        <Pill label="DH" on={chip === "dh"} onPress={() => setChip("dh")} />
        <Pill label="Enduro" on={chip === "en"} onPress={() => setChip("en")} />
        {/* Uma bolinha por dificuldade: carregar outra vez volta a Todas. */}
        {(Object.keys(difficulty) as Difficulty[]).map((d) => (
          <Pill key={d} on={chip === d} onPress={() => setChip(chip === d ? "all" : d)} accessibilityLabel={`Só ${difficulty[d].short.toLowerCase()}`}>
            <DifficultyMark level={d} size={11} />
          </Pill>
        ))}
        </ScrollView>
      </Animated.View>

      <View style={[styles.countRow, { top: top + 114 }]} pointerEvents="none">
        <Txt tabular style={styles.count}>
          {visible.length} {visible.length === 1 ? "pista" : "pistas"} · {zones} {zones === 1 ? "zona" : "zonas"}
        </Txt>
        <Txt style={styles.demo}>EXEMPLO</Txt>
      </View>

      <Tap
        onPress={async () => {
          // No telemóvel, o primeiro toque pede a permissão de localização.
          // No browser não há GPS: centra na posição de demonstração.
          if (here.demo && Platform.OS !== "web") {
            // A primeira posição chega uns instantes depois; o efeito abaixo centra quando chegar.
            wantLocate.current = true;
            await askPosition();
            return;
          }
          setCentred(true);
          map.current?.locate();
        }}
        scaleTo={0.92}
        accessibilityLabel="Centrar na minha posição"
        style={[styles.round44, { top: Math.min(height * 0.45, 376) }]}
      >
        <LiquidGlass radius={22} tint="rgba(22,29,24,0.38)" style={styles.round44In}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill={centred ? color.text : "none"} stroke={color.text} strokeWidth={1.6} strokeLinejoin="round">
            <Path d="M21 3 3 10.5l7.5 3 3 7.5z" />
          </Svg>
        </LiquidGlass>
      </Tap>

      {/* Trocar entre mapa de ruas e satélite (fica igual em todos os mapas). */}
      <Tap
        onPress={toggleMapStyle}
        scaleTo={0.92}
        feedback="select"
        accessibilityLabel={mapStyle === "ruas" ? "Mudar para satélite" : "Mudar para mapa de ruas"}
        style={[styles.round44, { top: Math.min(height * 0.45, 376) - 56 }]}
      >
        <LiquidGlass radius={22} tint="rgba(22,29,24,0.38)" style={styles.round44In}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill={mapStyle === "satelite" ? color.text : "none"} stroke={color.text} strokeWidth={1.6} strokeLinejoin="round">
            <Path d="M12 3 2.5 8 12 13l9.5-5z" />
            <Path d="m2.5 12.5 9.5 5 9.5-5M2.5 16.5l9.5 5 9.5-5" fill="none" />
          </Svg>
        </LiquidGlass>
      </Tap>

      {/* Ficha da pista ou, fechada, uma pílula para a voltar a abrir. */}
      <View pointerEvents="box-none" style={[styles.cardWrap, { bottom: cardBottom }]}>
        {showCard && current ? (
          <TrackCard track={current} onClose={() => setCardOpen(false)} />
        ) : (
          current &&
          visible.some((t) => t.id === current.id) && (
            <Animated.View entering={FadeInDown.delay(150).duration(400).easing(designEase)} exiting={FadeOut.duration(120)} style={{ alignItems: "center" }}>
              <Tap onPress={() => select(current.id)} scaleTo={0.96} accessibilityLabel={`Abrir ${current.name}`}>
                <LiquidGlass radius={22} tint="rgba(22,29,24,0.38)" style={styles.reopen}>
                  <DifficultyMark level={current.difficulty} />
                  <Txt style={styles.reopenText}>{current.name}</Txt>
                </LiquidGlass>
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

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.mapBg },
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  searchRow: { position: "absolute", left: layout.gutter, right: layout.gutter, flexDirection: "row", gap: 8 },
  search: { flex: 1, height: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16 },
  input: { flex: 1, minWidth: 0, height: 48, color: color.text, fontSize: 16, fontFamily: "Inter_500Medium", outlineStyle: "none" } as object,
  round48: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  chipsWrap: { position: "absolute", left: 0, right: 0 },
  chips: { flexDirection: "row", gap: 8, paddingHorizontal: layout.gutter },
  countRow: { position: "absolute", left: layout.gutter, right: layout.gutter, flexDirection: "row", justifyContent: "space-between" },
  count: { fontSize: 12, lineHeight: 15, fontWeight: "600", color: color.support, textShadowColor: color.bg, textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
  demo: { fontSize: 10, lineHeight: 15, letterSpacing: 0.6, color: color.text2 },
  round44: { position: "absolute", right: layout.gutter, width: 44, height: 44 },
  round44In: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  cardWrap: { position: "absolute", left: 8, right: 8 },
  card: { paddingTop: 8, paddingHorizontal: 18, paddingBottom: 18 },
  grabber: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: "#333E36", marginBottom: 12 },
  cardHead: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  cardTitle: { fontSize: 22, lineHeight: 27, fontWeight: "700", letterSpacing: -0.44, flexShrink: 1 },
  cardSub: { fontSize: 14, lineHeight: 18, color: color.text2 },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(238,240,232,0.10)", alignItems: "center", justifyContent: "center" },
  stats: { flexDirection: "row", gap: 8, marginTop: 18 },
  stat: { flex: 1, gap: 2 },
  statValue: { fontSize: 19, lineHeight: 23, fontWeight: "700", letterSpacing: -0.38 },
  statLabel: { fontSize: 12, lineHeight: 15, color: color.text2 },
  report: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: color.surface3 },
  reportText: { fontSize: 14, lineHeight: 18, color: color.support, flex: 1 },
  actions: { flexDirection: "row", gap: 10, marginTop: 16 },
  reopen: { height: 44, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 8 },
  reopenText: { fontSize: 15, lineHeight: 19, fontWeight: "600" },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sheetTitle: { fontSize: 22, lineHeight: 27, fontWeight: "800", letterSpacing: -0.44 },
  clear: { fontSize: 15, lineHeight: 19, fontWeight: "600", color: color.accent, paddingVertical: 8 },
  sheetLabel: { fontSize: 13, lineHeight: 17, fontWeight: "600", color: color.text2, marginTop: 18 },
});
