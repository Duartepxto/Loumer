import { setMapStyle, useMapStyle } from "../state/mapStyle";
import { useMyRides } from "../state/myRides";
import { useGarage } from "../state/garage";
import { myTracks, useTracksVersion } from "../state/userTracks";
import { useEffect, useState, type ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { BigButton, Seg, Toggle } from "../ui/Design";
import { Avatar, Demo, Ico, Page, T } from "../ui/Kit";
import { danger } from "../ui/Morph";
import { DoneCheck, ProgressRing, useFakeDownload } from "../ui/Progress";
import { Sheet } from "../ui/Sheet";
import { Tap } from "../ui/Tap";
import { initialsOf, useProfile } from "../state/profile";

function Sec({ children, right, i }: { children: string; right?: ReactNode; i: number }) {
  return (
    <Animated.View entering={rise(i)} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingTop: 26, paddingBottom: 6 }}>
      <T s={13} w="600" c={color.text2}>{children}</T>
      {right}
    </Animated.View>
  );
}

function Row({ children, right, onPress, h = 52 }: { children: ReactNode; right?: ReactNode; onPress?: () => void; h?: number }) {
  const body = (
    <>
      <View style={{ flex: 1 }}>{typeof children === "string" ? <T s={16}>{children}</T> : children}</View>
      {right}
    </>
  );
  return onPress ? (
    <Tap onPress={onPress} scaleTo={0.98} style={[styles.row, { minHeight: h }]}>
      {body}
    </Tap>
  ) : (
    <View style={[styles.row, { minHeight: h }]}>{body}</View>
  );
}

const Chev = () => <Ico n="chevron" size={14} c={color.text2} />;

/** Definições: conta, unidades, privacidade, notificações, mapas e dados. */
export function SettingsScreen() {
  const { push } = useNav();
  const me = useProfile();
  const mapStyle = useMapStyle();
  const { setTab } = useNav();
  const rides = useMyRides();
  const garage = useGarage();
  useTracksVersion();
  return (
    <>
      <Page backBg="transparent">
        <View style={{ paddingHorizontal: 16 }}>
          <Animated.View entering={rise(0)}>
            <T s={34} w="800" ls={-0.035}>Definições</T>
          </Animated.View>
          <Sec i={1}>Perfil</Sec>
          <Animated.View entering={rise(1)}>
            <Row h={68} onPress={() => push({ name: "editProfile", modal: true })} right={<Chev />}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Avatar ini={initialsOf(me.name)} size={44} me />
                <View style={{ gap: 2 }}>
                  <T s={16} w="600">{me.name}</T>
                  <T s={13} c={color.text2}>Sem conta · guardado neste telemóvel</T>
                </View>
              </View>
            </Row>
          </Animated.View>

          <Sec i={2}>Mapa</Sec>
          <Animated.View entering={rise(2)}>
            <Row right={<Seg value={mapStyle} onChange={setMapStyle} bg={color.surface} style={{ width: 160 }} options={[{ value: "ruas", label: "Ruas" }, { value: "satelite", label: "Satélite" }]} />}>Estilo do mapa</Row>
            <T s={13} lh={18} c={color.text2} style={{ marginTop: 6 }}>Fica igual em todos os mapas. Também se troca no botão de camadas do Explorar.</T>
          </Animated.View>

          <Sec i={3}>Os teus dados</Sec>
          <Animated.View entering={rise(3)}>
            <Row onPress={() => setTab("activity")} right={<View style={styles.val}><T s={15} num c={color.text2}>{rides.length}</T><Chev /></View>}>Gravações</Row>
            <Row right={<T s={15} num c={color.text2}>{myTracks().length}</T>}>Pistas criadas por ti</Row>
            <Row onPress={() => setTab("profile")} right={<View style={styles.val}><T s={15} num c={color.text2}>{garage.length}</T><Chev /></View>}>Bikes na garagem</Row>
            <T s={13} lh={18} c={color.text2} style={{ marginTop: 6 }}>Sem conta: tudo fica só neste telemóvel. Desinstalar a app apaga estes dados.</T>
          </Animated.View>

          <Sec i={4}>Ajuda</Sec>
          <Animated.View entering={rise(4)}>
            <Row onPress={() => push({ name: "assistant" })} right={<Chev />}>Perguntar ao Lou</Row>
            <Row onPress={() => push({ name: "notifications" })} right={<Chev />}>Novidades dos amigos</Row>
          </Animated.View>

          <Sec i={5} right={<Demo />}>Loumer Pro</Sec>
          <Animated.View entering={rise(5)}>
            <Row onPress={() => push({ name: "pro", modal: true })} right={<Chev />}>O que traria o Pro</Row>
            <Row onPress={() => push({ name: "plans" })} right={<Chev />}>Planos e preços</Row>
            <T s={13} lh={18} c={color.text2} style={{ marginTop: 6 }}>Só design: nenhum botão cobra nada.</T>
          </Animated.View>

          {/* Ecrãs que normalmente só aparecem em casos raros, para veres como são. */}
          <Sec i={6} right={<Demo />}>Outros ecrãs</Sec>
          <Animated.View entering={rise(6)}>
            {(
              [
                ["Boas-vindas e entrar", { name: "entry", modal: true }],
                ["Pedir localização", { name: "gpsPermission", modal: true }],
                ["Sem GPS", { name: "noGps" }],
                ["Sem rede", { name: "noNetwork" }],
                ["Atividade vazia", { name: "activityEmpty" }],
              ] as const
            ).map(([l, r]) => (
              <Row key={l} onPress={() => push(r)} right={<Chev />}>{l}</Row>
            ))}
            <T s={12} num c="#58655B" style={{ marginTop: 18 }}>Loumer 0.2.1 · projeto de portfólio</T>
          </Animated.View>
        </View>
      </Page>
    </>
  );
}

const zones = [
  { k: "s", name: "Sameiro", mb: 52, pos: [0.2, 0.3], done: true },
  { k: "b", name: "Bom Jesus", mb: 32, pos: [0.7, 0.6], done: true },
  { k: "m", name: "Monte Frio", mb: 31, pos: [0.1, 0.8], done: false },
  { k: "g", name: "Gerês (passeios)", mb: 188, pos: [0.5, 0.5], done: false },
];

/** Uma zona: miniatura, tamanho, e descarregar / cancelar / apagar. */
function Zone({ z, i, onMb }: { z: (typeof zones)[number]; i: number; onMb: (mb: number) => void }) {
  const d = useFakeDownload();
  const [had, setHad] = useState(z.done);
  const st = had ? "done" : d.st;
  const mb = st === "done" ? z.mb : st === "busy" ? Math.round(z.mb * d.p) : 0;
  useEffect(() => onMb(mb), [mb]); // eslint-disable-line react-hooks/exhaustive-deps
  const sub = st === "done" ? `${z.mb} MB · atualizado ontem` : st === "busy" ? `${mb} de ${z.mb} MB` : `${z.mb} MB`;
  // A miniatura é um recorte do mapa de relevo: cada zona mostra outra parte.
  const S = 48 * 600 / 160;
  return (
    <Animated.View entering={rise(0, 180 + i * 50)} style={styles.zone}>
      <View style={[styles.thumb, { opacity: st === "done" ? 1 : 0.45 }]}>
        <Image source={require("../../assets/design/relevo.jpg")} style={{ position: "absolute", width: S, height: S, left: -(S - 48) * z.pos[0], top: -(S - 48) * z.pos[1] }} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T s={16} w="600">{z.name}</T>
        <T s={13} num c={color.text2}>{sub}</T>
      </View>
      {st === "idle" && (
        <Tap onPress={() => d.start(1200 + z.mb * 12)} scaleTo={0.94} accessibilityLabel={`Descarregar ${z.name}`} style={styles.chip}>
          <T s={14} w="600">Descarregar</T>
        </Tap>
      )}
      {st === "busy" && (
        <Tap onPress={d.stop} scaleTo={0.9} accessibilityLabel="Cancelar descarga" style={styles.icon}>
          <ProgressRing p={d.p} size={40} stroke={3.5} stop />
        </Tap>
      )}
      {st === "done" && (
        <Tap
          onPress={() => {
            setHad(false);
            d.stop();
          }}
          scaleTo={0.9}
          accessibilityLabel={`Apagar ${z.name} deste telemóvel`}
          style={styles.icon}
        >
          <DoneCheck size={20} />
        </Tap>
      )}
    </Animated.View>
  );
}

/** Gerir as zonas descarregadas para andar sem rede. */
export function OfflineMapsScreen() {
  const [wifi, setWifi] = useState(true);
  const [used, setUsed] = useState<Record<string, number>>({});
  const total = Object.values(used).reduce((a, b) => a + b, 0);
  const bar = useAnimatedStyle(() => ({ width: withTiming(`${Math.max(1, (total / 512) * 100)}%`, { duration: 600, easing: designEase }) }));
  return (
    <Page backBg="transparent">
      <View style={{ paddingHorizontal: 16 }}>
        <Animated.View entering={rise(0)}>
          <T s={34} w="800" ls={-0.035}>Mapas offline</T>
        </Animated.View>
        <Animated.View entering={rise(1)}>
          <T s={15} lh={22} c={color.support} style={{ marginTop: 8 }}>No monte quase não há rede. Com a zona descarregada, o mapa, as pistas e a gravação funcionam na mesma.</T>
        </Animated.View>
        <Animated.View entering={rise(2)} style={{ gap: 8, marginTop: 22 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T s={13} w="600" num>{total} MB usados</T>
            <T s={13} num c={color.text2}>de 512 MB reservados</T>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: color.hairline, overflow: "hidden" }}>
            <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: color.text }, bar]} />
          </View>
        </Animated.View>
        <Animated.View entering={rise(3)}>
          <T s={13} w="600" c={color.text2} style={{ marginTop: 26 }}>Zonas</T>
        </Animated.View>
        {zones.map((z, i) => (
          <Zone
            key={z.k}
            z={z}
            i={i}
            onMb={(mb) => setUsed((u) => ({ ...u, [z.k]: mb }))}
          />
        ))}
        <Animated.View entering={rise(0, 400)} style={[styles.row, { minHeight: 64, borderBottomWidth: 0 }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <T s={16}>Atualizar só em Wi-Fi</T>
            <T s={13} c={color.text2}>As pistas mudam; atualizamos à noite</T>
          </View>
          <Toggle on={wifi} onChange={setWifi} label="Atualizar só em Wi-Fi" />
        </Animated.View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: color.hairline },
  val: { flexDirection: "row", alignItems: "center", gap: 10 },
  mini: { width: 110 },
  chip: { height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: color.surface3, justifyContent: "center" },
  sheetLink: { height: 48, alignItems: "center", justifyContent: "center" },
  danger: { height: 56, borderRadius: 28, backgroundColor: danger, alignItems: "center", justifyContent: "center" },
  zone: { flexDirection: "row", alignItems: "center", gap: 12, height: 72, borderBottomWidth: 1, borderBottomColor: color.hairline },
  thumb: { width: 48, height: 48, borderRadius: 12, overflow: "hidden", backgroundColor: color.surface },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
