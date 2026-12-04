import { useState, type ReactNode } from "react";
import {
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

// Loumer uses a warm, nearly black base, a single yellow signal and trail geometry.
const c = {
  bg: "#171310",
  black: "#100F0E",
  surface: "#251E19",
  edge: "#40352C",
  white: "#FFF4E8",
  sub: "#C7B6A6",
  acid: "#E5F393",
  green: "#BED7A4",
  orange: "#F4A583",
};
const paths = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  map: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15",
  record:
    "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6",
  activity: "M2 12h5l3-7 4 14 3-7h5",
  profile:
    "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z M12 7a3 3 0 1 0 0 6 3 3 0 1 0 0-6",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 4 4",
  mountain: "m2 19 8-14 3 5 2-3 7 12z M7 10l3 2 3-2",
  down: "M12 4v15m-5-5 5 5 5-5",
  flag: "M5 22V3h13l-2 4 2 4H5",
  bike: "M6 17a4 4 0 1 0 0 .1 M22 17a4 4 0 1 0 0 .1 M5 17l5-8 4 8H5m9 0 4-9-2-4h3m-9 5-1-3H7",
  chevron: "m9 5 7 7-7 7",
  cross: "M12 2v4m0 12v4M2 12h4m12 0h4 M12 5a7 7 0 1 0 0 14 7 7 0 1 0 0-14",
} as const;
type IconName = keyof typeof paths;
const tabs = [
  { id: "home", label: "Início" },
  { id: "map", label: "Explorar" },
  { id: "record", label: "Gravar" },
  { id: "activity", label: "Atividade" },
  { id: "profile", label: "Perfil" },
] as const;
type Tab = (typeof tabs)[number]["id"];
const trails = [
  {
    name: "Linha do Vale",
    region: "Serra da Lousã",
    difficulty: "Difícil",
    length: "2,8 km",
    drop: "−348 m",
    condition: "Piso seco",
  },
  {
    name: "Curvas do Pinhal",
    region: "Serra da Lousã",
    difficulty: "Moderada",
    length: "3,1 km",
    drop: "−260 m",
    condition: "Raízes húmidas",
  },
  {
    name: "Pedra Solta",
    region: "Serra da Lousã",
    difficulty: "Difícil",
    length: "1,9 km",
    drop: "−291 m",
    condition: "Pedra solta",
  },
];

function Icon({
  name,
  color = c.white,
  size = 22,
}: {
  name: IconName;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path
        d={paths[name]}
        stroke={color}
        fill="none"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
function Heading({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={s.title}>
      {children}
    </Text>
  );
}
function Button({
  label,
  onPress,
  icon = "arrow",
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.button, pressed && s.pressed]}
    >
      <Text style={s.buttonText}>{label}</Text>
      <Icon name={icon} color={c.black} size={20} />
    </Pressable>
  );
}
function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.chip, selected && s.chipActive]}
    >
      <Text style={[s.small, selected && s.chipInk]}>{label}</Text>
    </Pressable>
  );
}
function Metrics({ data }: { data: [string, string][] }) {
  return (
    <View style={s.metrics}>
      {data.map(([value, label]) => (
        <View key={label} style={s.metric}>
          <Text style={s.value}>{value}</Text>
          <Text style={s.small}>{label}</Text>
        </View>
      ))}
    </View>
  );
}
function Terrain({
  height = 220,
  index = 0,
}: {
  height?: number;
  index?: number;
}) {
  const lines = Array.from({ length: 13 }, (_, i) => i * 12 - 74);
  return (
    <View
      style={[s.terrain, { height }]}
      accessibilityLabel="Mapa de percurso ilustrativo"
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 220"
        preserveAspectRatio="xMidYMid slice"
        accessible={false}
      >
        <Path d="M0 0H360V220H0Z" fill="#292B21" />
        <Path
          d="M0 165C88 114 94 52 159 0H0Z M360 46C246 90 272 154 228 220H360Z"
          fill="#35392A"
        />
        {lines.map((i) => (
          <Path
            key={i}
            d={`M-30 ${51 + i}C41 ${72 + i} 64 ${-15 + i} 139 ${21 + i}S242 ${109 + i} 390 ${33 + i}`}
            fill="none"
            stroke="#565A43"
            strokeWidth={0.9}
          />
        ))}
        <Path
          d="M-10 186Q56 142 122 163T207 172Q271 137 370 153 M42 230Q87 165 82 122T118 32"
          fill="none"
          stroke="#84816D"
          strokeWidth={1.1}
          strokeDasharray="4 5"
        />
        <Path
          d={
            index % 2
              ? "M97 70 128 90 122 113 170 112 185 144 227 144 253 177"
              : "M94 61 131 67 149 88 135 107 181 121 164 141 212 151 232 171 266 166"
          }
          fill="none"
          stroke={c.acid}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle
          cx={index % 2 ? 97 : 94}
          cy={index % 2 ? 70 : 61}
          r={5}
          fill={c.acid}
          stroke={c.black}
          strokeWidth={2}
        />
        <Circle
          cx={index % 2 ? 253 : 266}
          cy={index % 2 ? 177 : 166}
          r={5}
          fill={c.black}
          stroke={c.acid}
          strokeWidth={2}
        />
      </Svg>
      <View style={s.mapNote}>
        <Text style={s.mapInk}>MAPA ILUSTRATIVO</Text>
      </View>
    </View>
  );
}
function MiniProfile() {
  return (
    <Svg
      width="100%"
      height={88}
      viewBox="0 0 360 88"
      preserveAspectRatio="none"
      accessible={false}
    >
      <Path d="M0 27H360 M0 54H360 M0 81H360" stroke={c.edge} strokeWidth={1} />
      <Path
        d="M0 14 20 12 37 19 52 21 75 29 94 28 111 42 129 36 151 50 177 55 197 51 228 64 252 63 275 72 298 69 319 78 342 77 360 83V88H0Z"
        fill="#4C5030"
      />
      <Path
        d="M0 14 20 12 37 19 52 21 75 29 94 28 111 42 129 36 151 50 177 55 197 51 228 64 252 63 275 72 298 69 319 78 342 77 360 83"
        fill="none"
        stroke={c.acid}
        strokeWidth={2.2}
      />
    </Svg>
  );
}

export default function DesignApp() {
  const [tab, setTab] = useState<Tab>("home");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todas");
  const [trail, setTrail] = useState(0);
  const [recording, setRecording] = useState<"idle" | "live" | "saved">("idle");
  const [activity, setActivity] = useState("Resumo");
  const [setup, setSetup] = useState(false);
  const found = trails.filter(
    (item) =>
      (filter === "Todas" || item.difficulty === filter) &&
      `${item.name} ${item.region}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const selected = found.includes(trails[trail]) ? trails[trail] : found[0];
  const openTrail = (index: number) => {
    setTrail(index);
    setTab("map");
  };
  return (
    <SafeAreaView style={s.frame}>
      <StatusBar barStyle="light-content" />
      <View style={s.phone}>
        <ScrollView
          key={tab}
          style={s.scroll}
          contentContainerStyle={s.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.top}>
            <View style={s.brand}>
              <Icon name="mountain" color={c.acid} size={25} />
              <Text style={s.brandText}>loumer</Text>
            </View>
            <Text style={s.demo}>DEMONSTRAÇÃO</Text>
          </View>
          {tab === "home" && (
            <>
              <View style={s.hero}>
                <Image
                  source={require("./assets/preview-downhill.jpg")}
                  style={s.heroImage}
                  resizeMode="cover"
                  accessibilityLabel="Praticante de downhill num trilho"
                />
                <Svg
                  style={StyleSheet.absoluteFill}
                  width="100%"
                  height="100%"
                  accessible={false}
                >
                  <Defs>
                    <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                      <Stop
                        offset="0.13"
                        stopColor="#14110C"
                        stopOpacity="0.02"
                      />
                      <Stop offset="1" stopColor="#171310" stopOpacity="0.96" />
                    </LinearGradient>
                  </Defs>
                  <Rect width="100%" height="100%" fill="url(#shade)" />
                </Svg>
                <View style={s.heroCopy}>
                  <Text accessibilityRole="header" style={s.heroTitle}>
                    A próxima{"\n"}descida.
                  </Text>
                  <Button
                    label="Gravar descida"
                    onPress={() => setTab("record")}
                    icon="record"
                  />
                </View>
              </View>
              <View style={s.sectionHead}>
                <Text accessibilityRole="header" style={s.h2}>
                  Última descida
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setTab("activity")}
                  style={s.link}
                >
                  <Text style={s.linkText}>Ver atividade</Text>
                  <Icon name="chevron" color={c.acid} size={15} />
                </Pressable>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => setTab("activity")}
                style={s.panel}
              >
                <View style={s.panelBody}>
                  <Text style={s.h3}>Linha do Vale</Text>
                  <Text style={s.small}>Serra da Lousã · Downhill</Text>
                  <Metrics
                    data={[
                      ["2,8 km", "Distância"],
                      ["−348 m", "Descida"],
                      ["4:46", "Tempo"],
                    ]}
                  />
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => openTrail(0)}
                style={s.row}
              >
                <Icon name="map" color={c.acid} />
                <View style={s.grow}>
                  <Text style={s.h3}>Explorar pistas</Text>
                  <Text style={s.small}>Traçados e condições do terreno</Text>
                </View>
                <Icon name="chevron" color={c.sub} />
              </Pressable>
            </>
          )}
          {tab === "map" && (
            <>
              <Heading>Explorar</Heading>
              <View style={s.search}>
                <Icon name="search" size={19} color={c.sub} />
                <TextInput
                  accessibilityLabel="Pesquisar pistas"
                  placeholder="Pesquisar pistas ou zonas"
                  value={search}
                  onChangeText={setSearch}
                  placeholderTextColor={c.sub}
                  style={s.input}
                />
              </View>
              <View style={s.chips}>
                {["Todas", "Moderada", "Difícil"].map((value) => (
                  <Chip
                    key={value}
                    label={value}
                    selected={filter === value}
                    onPress={() => setFilter(value)}
                  />
                ))}
              </View>
              {selected && <Terrain index={trails.indexOf(selected)} />}
              <View style={s.sectionHead}>
                <Text style={s.h2}>Pistas</Text>
                <Text style={s.small}>{found.length} na demonstração</Text>
              </View>
              {found.length === 0 && (
                <Text style={s.small}>
                  Sem resultados. Experimenta outro nome ou dificuldade.
                </Text>
              )}
              {found.map((item) => (
                <Pressable
                  accessibilityRole="button"
                  key={item.name}
                  accessibilityState={{ selected: item === selected }}
                  onPress={() => setTrail(trails.indexOf(item))}
                  style={[s.row, item === selected && s.chosen]}
                >
                  <Icon name="pin" color={c.acid} />
                  <View style={s.grow}>
                    <Text style={s.h3}>{item.name}</Text>
                    <Text style={s.small}>
                      {item.difficulty} · {item.length} · {item.drop}
                    </Text>
                  </View>
                  <Text style={s.condition}>{item.condition}</Text>
                </Pressable>
              ))}
            </>
          )}
          {tab === "record" && (
            <>
              <Heading>Gravar</Heading>
              <View style={s.sectionHead}>
                <View style={s.inline}>
                  <Icon name="bike" color={c.acid} />
                  <Text style={s.h3}>Downhill</Text>
                </View>
                <Text style={s.condition}>Sessão simulada</Text>
              </View>
              <Terrain height={236} />
              <View style={s.panel}>
                <View style={s.panelBody}>
                  <Text style={s.small}>
                    {recording === "live"
                      ? "A gravar · demonstração"
                      : "Duração da gravação"}
                  </Text>
                  <Text style={s.timer}>
                    {recording === "idle" ? "00:00" : "04:46"}
                  </Text>
                  <Metrics
                    data={
                      recording === "idle"
                        ? [
                            ["0,0 km", "Distância"],
                            ["0 m", "Descida"],
                          ]
                        : [
                            ["2,8 km", "Distância"],
                            ["−348 m", "Descida"],
                          ]
                    }
                  />
                </View>
              </View>
              <Button
                label={
                  recording === "idle"
                    ? "Iniciar demonstração"
                    : recording === "live"
                      ? "Terminar e guardar"
                      : "Ver descida"
                }
                icon={recording === "saved" ? "arrow" : "record"}
                onPress={() => {
                  if (recording === "saved") {
                    setActivity("Resumo");
                    setTab("activity");
                  } else setRecording(recording === "idle" ? "live" : "saved");
                }}
              />
            </>
          )}
          {tab === "activity" && (
            <>
              <Heading>Atividade</Heading>
              <View style={s.chips}>
                {["Resumo", "Setores"].map((value) => (
                  <Chip
                    key={value}
                    label={value}
                    selected={activity === value}
                    onPress={() => setActivity(value)}
                  />
                ))}
              </View>
              <View style={s.panel}>
                <Terrain height={178} />
                <View style={s.panelBody}>
                  <Text style={s.h2}>Linha do Vale</Text>
                  <Text style={s.small}>
                    Serra da Lousã · Descida de exemplo
                  </Text>
                  <Metrics
                    data={[
                      ["4:46", "Tempo"],
                      ["2,8 km", "Distância"],
                      ["−348 m", "Descida"],
                    ]}
                  />
                </View>
              </View>
              {activity === "Resumo" ? (
                <>
                  <Text style={s.h2}>Elevação</Text>
                  <MiniProfile />
                  <View style={s.sectionHead}>
                    <Text style={s.small}>642 m · Partida</Text>
                    <Text style={s.small}>294 m · Meta</Text>
                  </View>
                </>
              ) : (
                <>
                  <Text style={s.h2}>Tempos por setor</Text>
                  {[
                    ["01", "Entrada no bosque", "1:12"],
                    ["02", "Curvas do vale", "2:09"],
                    ["03", "Reta da meta", "1:25"],
                  ].map(([number, label, time]) => (
                    <View key={number} style={s.row}>
                      <Text style={s.condition}>{number}</Text>
                      <Text style={[s.h3, s.grow]}>{label}</Text>
                      <Text style={s.value}>{time}</Text>
                    </View>
                  ))}
                </>
              )}
            </>
          )}
          {tab === "profile" && (
            <>
              <Heading>Perfil</Heading>
              <View style={s.inline}>
                <View style={s.avatar}>
                  <Text style={s.avatarInk}>D</Text>
                </View>
                <View>
                  <Text style={s.h2}>Duarte</Text>
                  <Text style={s.small}>Perfil de demonstração</Text>
                </View>
              </View>
              <Metrics
                data={[
                  ["12", "Descidas"],
                  ["28,4 km", "Distância"],
                  ["3 240 m", "Descida"],
                ]}
              />
              <Text style={s.h2}>Garagem</Text>
              <View style={s.panel}>
                <Image
                  source={require("./assets/preview-bike.jpg")}
                  resizeMode="cover"
                  style={s.bike}
                  accessibilityLabel="Bicicleta de downhill Commencal"
                />
                <View style={s.panelBody}>
                  <Text style={s.h3}>Commencal Supreme DH</Text>
                  <Text style={s.small}>Downhill · Bicicleta de exemplo</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: setup }}
                    onPress={() => setSetup(!setup)}
                    style={s.link}
                  >
                    <Text style={s.linkText}>
                      {setup ? "Fechar setup" : "Ver setup"}
                    </Text>
                    <Icon name="chevron" size={16} color={c.acid} />
                  </Pressable>
                  {setup && (
                    <Metrics
                      data={[
                        ["24 psi", "Frente"],
                        ["27 psi", "Trás"],
                        ["8 cliques", "Rebound"],
                      ]}
                    />
                  )}
                </View>
              </View>
            </>
          )}
        </ScrollView>
        <View style={s.nav} accessibilityRole="tablist">
          {tabs.map((item) => {
            const active = item.id === tab;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: active }}
                onPress={() => setTab(item.id)}
                style={({ pressed }) => [
                  s.tab,
                  active && s.tabOn,
                  pressed && s.pressed,
                ]}
              >
                <Icon
                  name={item.id}
                  color={active ? c.acid : c.white}
                  size={21}
                />
                <Text
                  numberOfLines={1}
                  style={[s.tabLabel, active && s.tabLabelOn]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  frame: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#100E0D",
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 24) : 0,
  },
  phone: {
    position: "relative",
    flex: 1,
    width: "100%",
    maxWidth: 460,
    backgroundColor: c.bg,
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 110,
    gap: 16,
  },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 36,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 6 },
  brandText: {
    color: c.white,
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: -0.8,
  },
  demo: { fontSize: 10, letterSpacing: 1.55, color: c.sub, fontWeight: "700" },
  title: {
    fontSize: 44,
    lineHeight: 52,
    fontWeight: "800",
    letterSpacing: -1.55,
    color: c.white,
  },
  hero: {
    height: 366,
    borderRadius: 22,
    overflow: "hidden",
    justifyContent: "flex-end",
    backgroundColor: c.surface,
  },
  heroImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  heroCopy: { padding: 22, gap: 15 },
  heroTitle: {
    fontSize: 47,
    lineHeight: 48,
    color: c.white,
    letterSpacing: -1.65,
    fontWeight: "900",
  },
  button: {
    backgroundColor: c.acid,
    minHeight: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 9,
    gap: 10,
  },
  buttonText: { color: c.black, fontSize: 15, fontWeight: "800" },
  pressed: { opacity: 0.72 },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  h2: { fontSize: 23, fontWeight: "800", letterSpacing: -0.45, color: c.white },
  h3: { fontSize: 16, lineHeight: 20, fontWeight: "700", color: c.white },
  small: { fontSize: 13, lineHeight: 19, color: c.sub },
  link: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 3 },
  linkText: { fontSize: 13, color: c.acid, fontWeight: "700" },
  panel: { backgroundColor: c.surface, borderRadius: 16, overflow: "hidden" },
  panelBody: { padding: 16, gap: 8 },
  metrics: {
    flexDirection: "row",
    gap: 14,
    borderTopWidth: 1,
    borderTopColor: c.edge,
    paddingTop: 13,
    marginTop: 4,
  },
  metric: { flex: 1, gap: 4 },
  value: {
    fontSize: 21,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    color: c.white,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    minHeight: 60,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderColor: c.edge,
  },
  chosen: {
    backgroundColor: c.surface,
    borderRadius: 12,
    paddingHorizontal: 9,
  },
  grow: { flex: 1 },
  condition: { fontSize: 12, color: c.green, fontWeight: "700" },
  inline: { flexDirection: "row", alignItems: "center", gap: 12 },
  search: {
    backgroundColor: c.surface,
    borderRadius: 14,
    minHeight: 49,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: { flex: 1, color: c.white, fontSize: 15, paddingVertical: 11 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: c.edge,
    paddingHorizontal: 15,
  },
  chipActive: { backgroundColor: c.acid, borderColor: c.acid },
  chipInk: { color: c.black, fontWeight: "800" },
  terrain: { overflow: "hidden", backgroundColor: "#292B21", borderRadius: 14 },
  mapNote: {
    position: "absolute",
    right: 9,
    bottom: 9,
    backgroundColor: c.black,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  mapInk: { color: c.sub, fontSize: 9, fontWeight: "700", letterSpacing: 0.7 },
  timer: {
    fontSize: 48,
    fontWeight: "800",
    letterSpacing: -1.4,
    color: c.white,
    fontVariant: ["tabular-nums"],
  },
  avatar: {
    borderRadius: 24,
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.acid,
  },
  avatarInk: { fontSize: 23, fontWeight: "800", color: c.black },
  bike: { width: "100%", height: 195 },
  nav: {
    position: "absolute",
    bottom: 12,
    left: 13,
    right: 13,
    borderRadius: 36,
    backgroundColor: "#100F0E",
    borderColor: "#4D4338",
    borderWidth: 1,
    padding: 5,
    minHeight: 66,
    flexDirection: "row",
    gap: 2,
    elevation: 7,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 14,
  },
  tab: {
    flex: 1,
    borderRadius: 29,
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
    minHeight: 54,
  },
  tabOn: { backgroundColor: "#393A23" },
  tabLabel: { fontSize: 10, fontWeight: "600", color: c.sub },
  tabLabelOn: { color: c.acid },
});
