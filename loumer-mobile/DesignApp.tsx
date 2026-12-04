import { useState, type ReactNode } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import ExploreMap from "./ExploreMap";
import { RecordDesign, type RecordingState } from "./RecordDesign";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

// Graphite surfaces, warm white text and coral for controls and traces.
const c = {
  bg: "#0C1114",
  black: "#100E0D",
  surface: "#181F23",
  edge: "#30383B",
  white: "#F7F1EB",
  sub: "#B9C1C1",
  coral: "#FF9B80",
  green: "#B6D7C8",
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
const descents = [
  {
    title: "Linha do Vale",
    date: "3 dez",
    type: "Downhill",
    length: "2,8 km",
    drop: "−348 m",
    time: "4:46",
    elevation: ["642 m", "294 m"],
    sectors: ["1:12", "2:09", "1:25"],
  },
  {
    title: "Curvas do Pinhal",
    date: "29 nov",
    type: "Enduro",
    length: "3,1 km",
    drop: "−260 m",
    time: "5:18",
    elevation: ["580 m", "320 m"],
    sectors: ["1:38", "1:50", "1:50"],
  },
  {
    title: "Pedra Solta",
    date: "21 nov",
    type: "Downhill",
    length: "1,9 km",
    drop: "−291 m",
    time: "3:52",
    elevation: ["615 m", "324 m"],
    sectors: ["0:57", "1:27", "1:28"],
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
  compact = false,
}: {
  height?: number;
  index?: number;
  compact?: boolean;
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
        <Path d="M0 0H360V220H0Z" fill="#252C39" />
        <Path
          d="M0 165C88 114 94 52 159 0H0Z M360 46C246 90 272 154 228 220H360Z"
          fill="#303949"
        />
        {lines.map((i) => (
          <Path
            key={i}
            d={`M-30 ${51 + i}C41 ${72 + i} 64 ${-15 + i} 139 ${21 + i}S242 ${109 + i} 390 ${33 + i}`}
            fill="none"
            stroke="#515B6D"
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
          stroke={c.coral}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle
          cx={index % 2 ? 97 : 94}
          cy={index % 2 ? 70 : 61}
          r={5}
          fill={c.coral}
          stroke={c.black}
          strokeWidth={2}
        />
        <Circle
          cx={index % 2 ? 253 : 266}
          cy={index % 2 ? 177 : 166}
          r={5}
          fill={c.black}
          stroke={c.coral}
          strokeWidth={2}
        />
      </Svg>
      {!compact && (
        <View style={s.mapNote}>
          <Text style={s.mapInk}>MAPA ILUSTRATIVO</Text>
        </View>
      )}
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
        fill="#563D45"
      />
      <Path
        d="M0 14 20 12 37 19 52 21 75 29 94 28 111 42 129 36 151 50 177 55 197 51 228 64 252 63 275 72 298 69 319 78 342 77 360 83"
        fill="none"
        stroke={c.coral}
        strokeWidth={2.2}
      />
    </Svg>
  );
}

function BikeStage({ garageLight }: { garageLight: string }) {
  return (
    <View style={s.garageStage}>
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox="0 0 360 245"
        preserveAspectRatio="none"
        accessible={false}
      >
        <Defs>
          <RadialGradient id="garage" cx="50%" cy="42%" rx="68%" ry="65%">
            <Stop
              offset="0"
              stopColor={garageLight === "Estúdio" ? "#785349" : "#3A536D"}
            />
            <Stop offset="1" stopColor="#191920" />
          </RadialGradient>
        </Defs>
        <Rect width="360" height="245" fill="url(#garage)" />
        <Path
          d="M0 204H360 M58 245 161 204 M310 245 205 204"
          stroke={garageLight === "Estúdio" ? "#9D7365" : "#59748E"}
          strokeOpacity={0.45}
        />
        <Ellipse
          cx="181"
          cy="202"
          rx="142"
          ry="13"
          fill="#101016"
          opacity={0.6}
        />
      </Svg>
      <Image
        source={require("./assets/reference-bike.png")}
        resizeMode="contain"
        style={s.bike}
        accessibilityLabel="Bicicleta de downhill em bronze"
      />
    </View>
  );
}

export default function DesignApp() {
  return (
    <SafeAreaProvider>
      <DesignScreens />
    </SafeAreaProvider>
  );
}

function DesignScreens() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compactRecorder = height - insets.top - insets.bottom < 735;
  const dockBottom = Math.max(12, insets.bottom + 5);
  const [tab, setTab] = useState<Tab>("home");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todas");
  const [trail, setTrail] = useState(0);
  const [recording, setRecording] = useState<RecordingState>("idle");
  const [activity, setActivity] = useState("Resumo");
  const [detail, setDetail] = useState<number | null>(null);
  const [setup, setSetup] = useState(false);
  const [garageLight, setGarageLight] = useState("Estúdio");
  const ride = detail === null ? null : descents[detail];
  const openRide = (index: number) => {
    setDetail(index);
    setActivity("Resumo");
    setTab("activity");
  };
  const found = trails.filter(
    (item) =>
      (filter === "Todas" || item.difficulty === filter) &&
      `${item.name} ${item.region}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const selected = found.includes(trails[trail]) ? trails[trail] : found[0];
  const openTrail = (index: number) => {
    setSearch("");
    setFilter("Todas");
    setTrail(index);
    setTab("map");
  };
  return (
    <View style={[s.frame, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <View style={s.phone}>
        <ScrollView
          key={
            tab === "activity"
              ? `${tab}-${detail}`
              : tab === "profile"
                ? `${tab}-${setup}`
                : tab
          }
          style={s.scroll}
          contentContainerStyle={[
            s.content,
            { paddingBottom: dockBottom + 80 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {tab !== "record" && (
            <View style={s.top}>
              <View style={s.brand}>
                <Icon name="mountain" color={c.coral} size={25} />
                <Text style={s.brandText}>loumer</Text>
              </View>
              <Text style={s.demo}>DEMONSTRAÇÃO</Text>
            </View>
          )}
          {tab === "home" && (
            <>
              <View style={s.hero}>
                <Image
                  source={require("./assets/reference-descent.png")}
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
                        stopColor="#0C1114"
                        stopOpacity="0.02"
                      />
                      <Stop offset="1" stopColor="#0C1114" stopOpacity="0.97" />
                    </LinearGradient>
                  </Defs>
                  <Rect width="100%" height="100%" fill="url(#shade)" />
                </Svg>
                <View style={s.heroCopy}>
                  <Text accessibilityRole="header" style={s.heroTitle}>
                    Explora, grava{"\n"}e evolui.
                  </Text>
                </View>
              </View>
              <View style={s.homeActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setTab("record")}
                  style={({ pressed }) => [s.homeRecord, pressed && s.pressed]}
                >
                  <Icon name="record" color={c.black} size={18} />
                  <Text style={s.buttonText}>Gravar descida</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openTrail(0)}
                  style={({ pressed }) => [
                    s.secondaryAction,
                    pressed && s.pressed,
                  ]}
                >
                  <Icon name="map" color={c.coral} size={19} />
                  <Text style={s.h3}>Explorar</Text>
                </Pressable>
              </View>
              <View style={s.sectionHead}>
                <Text accessibilityRole="header" style={s.h2}>
                  Última atividade
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setDetail(null);
                    setTab("activity");
                  }}
                  style={s.link}
                >
                  <Text style={s.linkText}>Ver todas</Text>
                  <Icon name="chevron" color={c.coral} size={15} />
                </Pressable>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => openRide(0)}
                style={({ pressed }) => [s.homeRide, pressed && s.pressed]}
              >
                <View style={s.homeRideThumb}>
                  <Terrain compact height={94} />
                </View>
                <View style={s.grow}>
                  <Text style={s.h3}>{descents[0].title}</Text>
                  <Text style={s.small}>
                    {descents[0].date} · {descents[0].type}
                  </Text>
                  <View style={s.homeStats}>
                    <Text
                      style={s.homeStat}
                      accessibilityLabel="Distância 2,8 quilómetros"
                    >
                      {descents[0].length}
                    </Text>
                    <Text
                      style={s.homeStat}
                      accessibilityLabel="Duração 4 minutos e 46 segundos"
                    >
                      {descents[0].time}
                    </Text>
                    <Text
                      style={s.homeStat}
                      accessibilityLabel="Descida 348 metros"
                    >
                      {descents[0].drop}
                    </Text>
                  </View>
                </View>
                <Icon name="chevron" color={c.sub} size={16} />
              </Pressable>
              <View style={s.sectionHead}>
                <Text accessibilityRole="header" style={s.h2}>
                  Descobrir pistas
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={s.link}
                  onPress={() => openTrail(0)}
                >
                  <Text style={s.linkText}>Ver mais</Text>
                  <Icon name="chevron" color={c.coral} size={15} />
                </Pressable>
              </View>
              <View style={s.homeDiscover}>
                {trails.slice(1).map((item, index) => (
                  <Pressable
                    key={item.name}
                    accessibilityRole="button"
                    onPress={() => openTrail(index + 1)}
                    style={({ pressed }) => [
                      s.discoveryCard,
                      pressed && s.pressed,
                    ]}
                  >
                    <Terrain compact height={82} index={index + 1} />
                    <View style={s.discoveryCopy}>
                      <Text style={s.h3}>{item.name}</Text>
                      <Text style={s.small}>
                        {item.difficulty} · {item.length}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </>
          )}
          {tab === "map" && (
            <>
              <View style={s.sectionHead}>
                <Heading>Explorar</Heading>
                <View style={s.inline}>
                  <Icon name="pin" size={15} color={c.coral} />
                  <Text style={s.small}>Lousã</Text>
                </View>
              </View>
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
              <View style={s.realMap}>
                <ExploreMap
                  index={selected ? trails.indexOf(selected) : -1}
                  visible={found.map((item) => trails.indexOf(item))}
                  onSelect={setTrail}
                />
              </View>
              {selected && (
                <View style={s.trailSheet} accessibilityLiveRegion="polite">
                  <View style={s.trailHandle} />
                  <View style={s.inline}>
                    <View style={s.rideThumb}>
                      <Terrain
                        compact
                        height={67}
                        index={trails.indexOf(selected)}
                      />
                    </View>
                    <View style={s.grow}>
                      <Text style={s.h3}>{selected.name}</Text>
                      <Text style={s.small}>
                        {selected.region} · {selected.length}
                      </Text>
                      <Text style={s.linkText}>
                        {selected.difficulty} · Pista de exemplo
                      </Text>
                    </View>
                  </View>
                </View>
              )}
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
                  <Icon name="pin" color={c.coral} />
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
            <RecordDesign
              state={recording}
              update={setRecording}
              showActivity={() => openRide(0)}
              bottomInset={insets.bottom}
              compact={compactRecorder}
            >
              <Terrain height={compactRecorder ? 120 : 164} compact />
            </RecordDesign>
          )}
          {tab === "activity" && !ride && (
            <>
              <Heading>Atividade</Heading>
              <Text style={s.small}>Histórico de descidas de exemplo</Text>
              {descents.map((entry, index) => (
                <Pressable
                  key={entry.title}
                  accessibilityRole="button"
                  onPress={() => openRide(index)}
                  style={s.rideCard}
                >
                  <View style={s.rideThumb}>
                    <Terrain height={88} index={index} compact />
                  </View>
                  <View style={s.grow}>
                    <Text style={s.small}>
                      {entry.date} · {entry.type}
                    </Text>
                    <Text style={s.h3}>{entry.title}</Text>
                    <Text style={s.small}>
                      {entry.length} · {entry.drop}
                    </Text>
                  </View>
                  <Text style={s.rideTime}>{entry.time}</Text>
                  <Icon name="chevron" color={c.coral} size={17} />
                </Pressable>
              ))}
            </>
          )}
          {tab === "activity" && ride && (
            <>
              <Pressable
                accessibilityRole="button"
                style={s.link}
                onPress={() => setDetail(null)}
              >
                <Text style={s.linkText}>Atividade</Text>
              </Pressable>
              <Heading>{ride.title}</Heading>
              <View style={s.panel}>
                <Terrain height={178} index={detail ?? 0} />
                <View style={s.panelBody}>
                  <Text style={s.small}>
                    Serra da Lousã · {ride.date} · {ride.type}
                  </Text>
                  <Metrics
                    data={[
                      [ride.time, "Tempo"],
                      [ride.length, "Distância"],
                      [ride.drop, "Descida"],
                    ]}
                  />
                </View>
              </View>
              <View style={s.segmentRail}>
                {["Resumo", "Setores", "Pista"].map((value) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: activity === value }}
                    onPress={() => setActivity(value)}
                    style={[s.segment, activity === value && s.segmentOn]}
                  >
                    <Text style={[s.small, activity === value && s.segmentInk]}>
                      {value}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {activity === "Resumo" ? (
                <>
                  <Text style={s.h2}>Elevação</Text>
                  <View style={s.elevationFrame}>
                    <View style={s.elevationScale}>
                      <Text style={s.axis}>{ride.elevation[0]}</Text>
                      <Text style={s.axis}>{ride.elevation[1]}</Text>
                    </View>
                    <View style={s.grow}>
                      <MiniProfile />
                    </View>
                  </View>
                  <View style={s.sectionHead}>
                    <Text style={s.axis}>0 km</Text>
                    <Text style={s.axis}>{ride.length}</Text>
                  </View>
                  <View style={s.sectionHead}>
                    <Text style={s.h2}>Setores</Text>
                    <Pressable
                      accessibilityRole="button"
                      style={s.link}
                      onPress={() => setActivity("Setores")}
                    >
                      <Text style={s.linkText}>Ver todos</Text>
                    </Pressable>
                  </View>
                  <View style={s.row}>
                    <Icon name="flag" color={c.coral} />
                    <Text style={[s.h3, s.grow]}>Setor 1</Text>
                    <Text style={s.value}>{ride.sectors[0]}</Text>
                  </View>
                </>
              ) : activity === "Pista" ? (
                <View style={s.panelBody}>
                  <Text style={s.h2}>{ride.title}</Text>
                  <Text style={s.small}>
                    Traçado ilustrativo · Serra da Lousã
                  </Text>
                  <Text style={s.small}>
                    {ride.sectors.length} setores · {ride.length}
                  </Text>
                </View>
              ) : (
                <>
                  <Text style={s.h2}>Tempos por setor</Text>
                  {ride.sectors.map((time, index) => (
                    <View key={index} style={s.row}>
                      <Text style={[s.h3, s.grow]}>Setor {index + 1}</Text>
                      <Text style={s.value}>{time}</Text>
                    </View>
                  ))}
                </>
              )}
            </>
          )}
          {tab === "profile" && setup && (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSetup(false)}
                style={s.link}
              >
                <Text style={s.linkText}>Voltar ao perfil</Text>
              </Pressable>
              <Heading>Setup da bicicleta</Heading>
              <View style={s.panel}>
                <BikeStage garageLight={garageLight} />
                <View style={s.panelBody}>
                  <Text style={s.h3}>Downhill Bronze</Text>
                  <Text style={s.small}>Setup de exemplo</Text>
                </View>
              </View>
              <Text style={s.h2}>Pneus</Text>
              <View style={s.setupRows}>
                {[
                  ["Pressão dianteira", "24 psi"],
                  ["Pressão traseira", "27 psi"],
                ].map(([label, value]) => (
                  <View key={label} style={s.setupRow}>
                    <Text style={s.small}>{label}</Text>
                    <Text style={s.homeStat}>{value}</Text>
                  </View>
                ))}
              </View>
              <Text style={s.h2}>Suspensão</Text>
              <View style={s.setupRows}>
                <View style={s.setupRow}>
                  <Text style={s.small}>Curso dianteiro e traseiro</Text>
                  <Text style={s.homeStat}>200 mm</Text>
                </View>
                <View style={s.setupRow}>
                  <Text style={s.small}>Rebound</Text>
                  <Text style={s.homeStat}>8 cliques</Text>
                </View>
              </View>
            </>
          )}
          {tab === "profile" && !setup && (
            <>
              <Heading>Perfil</Heading>
              <View style={s.profileSurface}>
                <View style={s.inline}>
                  <View style={s.avatar}>
                    <Text style={s.avatarInk}>D</Text>
                  </View>
                  <View>
                    <Text style={s.h2}>Duarte</Text>
                    <Text style={s.small}>@duarte · Perfil de exemplo</Text>
                  </View>
                </View>
                <Metrics
                  data={[
                    ["12", "Descidas"],
                    ["28,4 km", "Distância"],
                    ["3 240 m", "Descida"],
                  ]}
                />
              </View>
              <View style={s.sectionHead}>
                <Text style={s.h2}>Garagem</Text>
                <Text style={s.small}>1 bicicleta</Text>
              </View>
              <View style={s.panel}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Abrir setup da bicicleta"
                  onPress={() => setSetup(true)}
                >
                  <BikeStage garageLight={garageLight} />
                </Pressable>
                <View style={s.panelBody}>
                  <Text style={s.h3}>Downhill Bronze</Text>
                  <Text style={s.small}>Downhill · Bicicleta de exemplo</Text>
                  <View style={s.chips}>
                    {["Estúdio", "Noite"].map((light) => (
                      <Chip
                        key={light}
                        label={light}
                        selected={light === garageLight}
                        onPress={() => setGarageLight(light)}
                      />
                    ))}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setSetup(true)}
                    style={s.link}
                  >
                    <Text style={s.linkText}>Ver setup</Text>
                    <Icon name="chevron" size={16} color={c.coral} />
                  </Pressable>
                </View>
              </View>
            </>
          )}
        </ScrollView>
        <View
          style={[s.nav, { bottom: dockBottom }]}
          accessibilityRole="tablist"
        >
          {tabs.map((item) => {
            const active = item.id === tab;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: active }}
                aria-selected={active}
                onPress={() => {
                  if (item.id === "activity") setDetail(null);
                  if (item.id === "profile") setSetup(false);
                  setTab(item.id);
                }}
                style={({ pressed }) => [s.tab, pressed && s.pressed]}
              >
                <View style={[s.tabIcon, active && s.activeIcon]}>
                  <Icon
                    name={item.id}
                    color={active ? c.coral : c.white}
                    size={21}
                  />
                </View>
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
    </View>
  );
}

const s = StyleSheet.create({
  trailSheet: {
    backgroundColor: c.surface,
    borderRadius: 17,
    padding: 12,
    gap: 9,
    borderWidth: 1,
    borderColor: c.edge,
  },
  trailHandle: {
    width: 28,
    height: 3,
    borderRadius: 2,
    alignSelf: "center",
    backgroundColor: "#657272",
  },
  segmentRail: {
    backgroundColor: c.surface,
    flexDirection: "row",
    borderRadius: 18,
    padding: 3,
  },
  segment: {
    minHeight: 44,
    flex: 1,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  segmentOn: { backgroundColor: c.coral },
  segmentInk: { color: c.black, fontWeight: "800" },
  elevationFrame: { flexDirection: "row", gap: 9 },
  elevationScale: { justifyContent: "space-between" },
  axis: { color: c.sub, fontSize: 11, fontVariant: ["tabular-nums"] },
  setupRows: {
    backgroundColor: c.surface,
    borderRadius: 14,
    overflow: "hidden",
  },
  setupRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 47,
    gap: 9,
    paddingHorizontal: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: c.edge,
  },
  homeRecord: {
    flexGrow: 1.28,
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: c.coral,
  },
  homeRide: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: c.surface,
    borderRadius: 15,
    padding: 9,
  },
  homeRideThumb: { width: 88, borderRadius: 10, overflow: "hidden" },
  homeStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 12,
    rowGap: 4,
    marginTop: 8,
  },
  homeStat: {
    color: c.white,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
  },
  homeDiscover: { flexDirection: "row", gap: 10 },
  discoveryCard: {
    flex: 1,
    borderRadius: 13,
    overflow: "hidden",
    backgroundColor: c.surface,
  },
  discoveryCopy: { padding: 10, gap: 3 },
  realMap: {
    height: 365,
    overflow: "hidden",
    borderRadius: 18,
    backgroundColor: "#e5e2d8",
  },
  homeActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    alignItems: "stretch",
  },
  secondaryAction: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    borderWidth: 1,
    borderColor: c.edge,
    borderRadius: 14,
    gap: 8,
    paddingHorizontal: 13,
  },
  console: {
    backgroundColor: "#292B39",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: c.edge,
  },
  rideCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 10,
    backgroundColor: c.surface,
    borderRadius: 16,
  },
  rideThumb: { width: 76, borderRadius: 10, overflow: "hidden" },
  rideTime: {
    fontSize: 18,
    fontWeight: "800",
    color: c.white,
    fontVariant: ["tabular-nums"],
  },
  profileSurface: {
    padding: 17,
    gap: 14,
    borderRadius: 16,
    backgroundColor: c.surface,
  },
  garageStage: {
    height: 245,
    justifyContent: "center",
    paddingHorizontal: 12,
    backgroundColor: "#27222A",
  },
  frame: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#111219",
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
    gap: 13,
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
    height: 277,
    marginHorizontal: -20,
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
  heroCopy: { paddingHorizontal: 22, paddingBottom: 23 },
  heroTitle: {
    fontSize: 40,
    lineHeight: 42,
    color: c.white,
    letterSpacing: -1.65,
    fontWeight: "900",
  },
  button: {
    backgroundColor: c.coral,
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
  linkText: { fontSize: 13, color: c.coral, fontWeight: "700" },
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
  chipActive: { backgroundColor: c.coral, borderColor: c.coral },
  chipInk: { color: c.black, fontWeight: "800" },
  terrain: { overflow: "hidden", backgroundColor: "#252C39", borderRadius: 14 },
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
    fontSize: 66,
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
    backgroundColor: c.coral,
  },
  avatarInk: { fontSize: 23, fontWeight: "800", color: c.black },
  bike: { width: "100%", height: 215 },
  nav: {
    position: "absolute",
    left: 15,
    right: 15,
    borderRadius: 34,
    backgroundColor: "rgba(19,24,27,0.96)",
    borderColor: "#42494B",
    borderWidth: 1,
    padding: 5,
    minHeight: 62,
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
  tabIcon: {
    width: 34,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  activeIcon: {
    backgroundColor: "#432E29",
    borderWidth: 1,
    borderColor: "#684037",
    width: 44,
  },
  tabLabel: { fontSize: 10, fontWeight: "600", color: c.sub },
  tabLabelOn: { color: c.coral },
});
