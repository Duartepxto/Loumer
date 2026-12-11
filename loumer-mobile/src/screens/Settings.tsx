import { setMapStyle, useMapStyle } from "../state/mapStyle";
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
  const [t, setT] = useState({ pub: true, hide: true, cond: true, beat: true, lou: false });
  const flip = (k: keyof typeof t) => (v: boolean) => setT({ ...t, [k]: v });
  const [u, setU] = useState<"km" | "mi">("km");
  const [c, setC] = useState<"C" | "F">("C");
  const mf = useFakeDownload();
  const [ask, setAsk] = useState<"" | "out" | "del">("");
  return (
    <>
      <Page backBg="transparent" right={<Demo />}>
        <View style={{ paddingHorizontal: 16 }}>
          <Animated.View entering={rise(0)}>
            <T s={34} w="800" ls={-0.035}>Definições</T>
          </Animated.View>
          <Sec i={1}>Conta</Sec>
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
            <Row onPress={() => push({ name: "subscription" })} right={<View style={styles.val}><T s={15} c={color.text2}>Pro anual</T><Chev /></View>}>
              Subscrição
            </Row>
          </Animated.View>

          <Sec i={2}>Unidades</Sec>
          <Animated.View entering={rise(2)}>
            <Row right={<Seg value={u} onChange={setU} bg={color.surface} style={styles.mini} options={[{ value: "km", label: "km" }, { value: "mi", label: "mi" }]} />}>Distância</Row>
            <Row right={<Seg value={c} onChange={setC} bg={color.surface} style={styles.mini} options={[{ value: "C", label: "°C" }, { value: "F", label: "°F" }]} />}>Temperatura</Row>
            <Row right={<Seg value={mapStyle} onChange={setMapStyle} bg={color.surface} style={{ width: 160 }} options={[{ value: "ruas", label: "Ruas" }, { value: "satelite", label: "Satélite" }]} />}>Mapa</Row>
          </Animated.View>

          <Sec i={3}>Privacidade</Sec>
          <Animated.View entering={rise(3)}>
            <Row right={<Toggle on={t.pub} onChange={flip("pub")} label="Perfil público" />}>Perfil público</Row>
            <Row right={<Toggle on={t.hide} onChange={flip("hide")} label="Esconder partida e chegada" />}>Esconder partida e chegada</Row>
            <Row right={<View style={styles.val}><T s={15} c={color.text2}>Amigos</T><Chev /></View>}>Quem vê os meus tempos</Row>
          </Animated.View>

          <Sec i={4}>Notificações</Sec>
          <Animated.View entering={rise(4)}>
            <Row right={<Toggle on={t.cond} onChange={flip("cond")} label="Condições dos trilhos" />}>Condições dos trilhos</Row>
            <Row right={<Toggle on={t.beat} onChange={flip("beat")} label="Bateram o meu tempo" />}>Bateram o meu tempo</Row>
            <Row right={<Toggle on={t.lou} onChange={flip("lou")} label="Lembretes do Lou" />}>Lembretes do Lou</Row>
          </Animated.View>

          <Sec
            i={5}
            right={
              <Tap onPress={() => push({ name: "offlineMaps" })} hitSlop={10} scaleTo={0.94}>
                <T s={14} w="600" c={color.accent}>Gerir</T>
              </Tap>
            }
          >
            Mapas offline
          </Sec>
          <Animated.View entering={rise(5)}>
            <Row right={<DoneCheck />}>
              <T s={16}>Sameiro e Bom Jesus</T>
              <T s={13} num c={color.text2}>84 MB · atualizado ontem</T>
            </Row>
            <Row
              right={
                mf.st === "idle" ? (
                  <Tap onPress={() => mf.start(2600)} scaleTo={0.94} style={styles.chip}>
                    <T s={14} w="600">Descarregar</T>
                  </Tap>
                ) : mf.st === "busy" ? (
                  <View style={styles.val} accessibilityLabel={`A descarregar Monte Frio, ${Math.round(mf.p * 100)} %`}>
                    <ProgressRing p={mf.p} />
                    <T s={13} w="600" num c={color.support}>{Math.round(mf.p * 100)} %</T>
                  </View>
                ) : (
                  <DoneCheck />
                )
              }
            >
              <T s={16}>Monte Frio</T>
              <T s={13} num c={color.text2}>{mf.st === "idle" ? "31 MB" : mf.st === "busy" ? `${Math.round(31 * mf.p)} de 31 MB` : "31 MB · agora mesmo"}</T>
            </Row>
          </Animated.View>

          <Sec i={6}>Loumer Pro</Sec>
          <Animated.View entering={rise(6)}>
            <Row onPress={() => push({ name: "pro", modal: true })} right={<Chev />}>O que traz o Pro</Row>
            <Row onPress={() => push({ name: "plans" })} right={<Chev />}>Planos e preços</Row>
            <Row onPress={() => push({ name: "payments" })} right={<Chev />}>Pagamentos e recibos</Row>
          </Animated.View>

          <Sec i={7}>Ajuda</Sec>
          <Animated.View entering={rise(7)}>
            <Row onPress={() => push({ name: "assistant" })} right={<Chev />}>Perguntar ao Lou</Row>
            <Row onPress={() => push({ name: "notifications" })} right={<Chev />}>Notificações</Row>
          </Animated.View>

          <Sec i={8}>Dados</Sec>
          <Animated.View entering={rise(6)}>
            <Row>Exportar descidas (GPX)</Row>
            <Row onPress={() => setAsk("out")}>Terminar sessão</Row>
            <Tap onPress={() => setAsk("del")} scaleTo={0.98} style={{ minHeight: 52, justifyContent: "center" }}>
              <T s={16} c={danger}>Apagar conta</T>
            </Tap>
          </Animated.View>

          {/* Só para a demonstração: abre os estados que normalmente só aparecem em casos raros. */}
          <Sec i={9}>Demo: outros estados</Sec>
          <Animated.View entering={rise(9)}>
            {(
              [
                ["Boas-vindas e entrar", { name: "entry", modal: true }],
                ["Pedir localização", { name: "gpsPermission", modal: true }],
                ["Sem GPS", { name: "noGps" }],
                ["Sem rede", { name: "noNetwork" }],
                ["Atividade vazia", { name: "activityEmpty" }],
                ["Pista sem tempos", { name: "track", id: "trilho-dos-moinhos" }],
                ["Pagamento pendente", { name: "paymentPending" }],
              ] as const
            ).map(([l, r]) => (
              <Row key={l} onPress={() => push(r)} right={<Chev />}>{l}</Row>
            ))}
            <T s={12} num c="#58655B" style={{ marginTop: 18 }}>Loumer 1.0 · projeto de portfólio</T>
          </Animated.View>
        </View>
      </Page>
      <Sheet visible={ask === "out"} onClose={() => setAsk("")}>
        <T s={22} w="800" ls={-0.02}>Terminar sessão?</T>
        <T s={15} lh={22} c={color.support} style={{ marginTop: 8 }}>As descidas ficam guardadas na conta. Os mapas offline saem deste telemóvel.</T>
        <View style={{ gap: 10, marginTop: 22 }}>
          <BigButton
            label="Terminar sessão"
            onPress={() => {
              setAsk("");
              push({ name: "entry", modal: true });
            }}
          />
          <Tap onPress={() => setAsk("")} scaleTo={0.97} style={styles.sheetLink}>
            <T s={16} w="600" c={color.support}>Cancelar</T>
          </Tap>
        </View>
      </Sheet>
      <Sheet visible={ask === "del"} onClose={() => setAsk("")}>
        <T s={22} w="800" ls={-0.02}>Apagar a conta?</T>
        <T s={15} lh={22} c={color.support} style={{ marginTop: 8 }}>Apagamos as 412 descidas, os tempos e a garagem. Não dá para desfazer. Cancela primeiro a subscrição na App Store.</T>
        <View style={{ gap: 10, marginTop: 22 }}>
          <Tap onPress={() => setAsk("")} scaleTo={0.97} feedback="medium" style={[styles.danger]}>
            <T s={17} w="800">Apagar para sempre</T>
          </Tap>
          <Tap onPress={() => setAsk("")} scaleTo={0.97} style={styles.sheetLink}>
            <T s={16} w="600" c={color.support}>Manter conta</T>
          </Tap>
        </View>
      </Sheet>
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
    <Page backBg="transparent" right={<Demo />}>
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
