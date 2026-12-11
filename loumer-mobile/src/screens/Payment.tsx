import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeOut, ZoomIn } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useHideTabBar, useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Toggle } from "../ui/Design";
import { GrowBar } from "../ui/Fx";
import { Back, Demo, Ico, ProTag, T } from "../ui/Kit";
import { Lou } from "../ui/Lou";
import { MorphButton, danger, type MorphState } from "../ui/Morph";
import { useTopInset } from "../ui/Screen";
import { Tap } from "../ui/Tap";

/** Topo com voltar e DEMO. Estes ecrãs têm o botão em baixo, por isso a barra sai. */
function Top() {
  useHideTabBar(true);
  const top = useTopInset();
  return (
    <View pointerEvents="box-none" style={[styles.top, { top: top + 10 }]}>
      <Back bg="transparent" />
      <Demo />
    </View>
  );
}

/** Corre a simulação: espera `ms` e chama `done`. Limpa tudo ao sair do ecrã. */
function useTimers() {
  const t = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => t.current.forEach(clearTimeout), []);
  return (fn: () => void, ms: number) => t.current.push(setTimeout(fn, ms));
}

const Apple = () => (
  <Svg width={16} height={18} viewBox="0 0 16 18" fill={color.text}>
    <Path d="M13 9.6c0-2 1.6-2.9 1.7-3a3.7 3.7 0 0 0-2.9-1.6c-1.2-.1-2.4.7-3 .7s-1.6-.7-2.6-.7A3.9 3.9 0 0 0 2.9 7c-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2s1.4-.6 2.6-.6 1.5.6 2.6.6 1.7-1 2.4-2a8 8 0 0 0 1-2.2A3.4 3.4 0 0 1 13 9.6zM11 3.4A3.4 3.4 0 0 0 11.8 1a3.5 3.5 0 0 0-2.3 1.2 3.2 3.2 0 0 0-.8 2.3A2.9 2.9 0 0 0 11 3.4z" />
  </Svg>
);

/**
 * Pagamento do teste grátis. É uma simulação: nada é cobrado.
 * Há um interruptor de demonstração para ver o caso "recusado".
 */
export function PaymentScreen({ plan = "A" }: { plan?: string }) {
  const { popToRoot } = useNav();
  const top = useTopInset();
  const later = useTimers();
  const [st, setSt] = useState<MorphState>("idle");
  const [wide, setWide] = useState(true);
  const [fail, setFail] = useState(false);
  const family = plan.startsWith("F");
  const year = plan.endsWith("A");
  const name = `Loumer ${family ? "Família" : "Pro"} · ${year ? "Anual" : "Mensal"}`;
  const price = family ? (year ? "59,99 € / ano" : "8,99 € / mês") : year ? "39,99 € / ano" : "5,99 € / mês";
  const press = () => {
    if (st === "idle") {
      setSt("busy");
      setWide(false);
      later(() => {
        setSt(fail ? "fail" : "ok");
        later(() => setWide(true), 650);
      }, 1900);
    } else if (st === "fail") {
      setSt("idle");
      setWide(true);
    } else if (st === "ok") popToRoot();
  };
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Top />
      {st !== "ok" && (
        <Animated.View exiting={FadeOut.duration(300)} style={[styles.body, { top: top + 64, opacity: st === "busy" ? 0.4 : 1 }]}>
          <Animated.View entering={rise(0)}>
            <T s={34} w="800" ls={-0.035}>Pagamento</T>
          </Animated.View>
          <Animated.View entering={rise(1)} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 22 }}>
            <ProTag />
            <T s={17} w="700">{name}</T>
          </Animated.View>
          <Animated.View entering={rise(2)} style={{ marginTop: 14 }}>
            {[
              ["14 dias grátis", <T key="a" s={15} num c={color.text2}>até 28 dez.</T>],
              ["Depois", <T key="b" s={15} num>{price}</T>],
              [
                "Pagar com",
                <View key="c" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Apple />
                  <T s={15} w="600">Apple Pay</T>
                </View>,
              ],
            ].map(([l, r]) => (
              <View key={l as string} style={styles.row}>
                <T s={15}>{l}</T>
                {r}
              </View>
            ))}
          </Animated.View>
          <Animated.View entering={rise(3)} style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 26 }}>
            <T s={15} c={color.support}>Hoje</T>
            <T s={52} lh={52} w="800" ls={-0.05} num>0,00 €</T>
          </Animated.View>
          <Animated.View entering={rise(4)}>
            <T s={13} lh={19} c={color.text2} style={{ marginTop: 12 }}>Cancela até 28 dez. e não pagas nada. Avisamos-te dois dias antes.</T>
          </Animated.View>
          <Animated.View entering={rise(5)} style={styles.demoRow}>
            <T s={13} c={color.text2}>Demo: simular pagamento recusado</T>
            <Toggle on={fail} onChange={setFail} label="Simular pagamento recusado" />
          </Animated.View>
        </Animated.View>
      )}
      {st === "ok" && (
        <View style={[styles.done, { top: top + 106 }]}>
          <Animated.View entering={rise(0, 100)} style={styles.lou}>
            <Lou size={128} />
          </Animated.View>
          <Animated.View entering={rise(0, 200)}>
            <T s={34} lh={36} w="800" ls={-0.035} center style={{ marginTop: 26 }}>Bem-vindo ao {family ? "Família" : "Pro"}</T>
          </Animated.View>
          <Animated.View entering={rise(0, 280)}>
            <T s={16} lh={23} c={color.support} center style={{ marginTop: 10 }}>O fantasma já está à tua espera na Linha do Vale.</T>
          </Animated.View>
          <Animated.View entering={rise(0, 360)} style={{ flexDirection: "row", gap: 22, marginTop: 28 }}>
            <T s={14} num c={color.text2}>Teste até 28 dez.</T>
            <T s={14} c={color.text2}>·</T>
            <T s={14} c={color.text2}>Recibo no email</T>
          </Animated.View>
        </View>
      )}
      {st === "fail" && (
        <Animated.View entering={rise(0)} style={styles.failMsg}>
          <T s={17} w="700" center>Pagamento recusado</T>
          <T s={14} c={color.text2} center>A loja não aprovou. Não foi cobrado nada.</T>
        </Animated.View>
      )}
      <View style={styles.bottom}>
        <T s={13} c={color.text2} style={{ height: 18 }}>{st === "busy" ? "A confirmar com a App Store…" : ""}</T>
        <MorphButton state={st} wide={wide} onPress={press} labels={{ idle: "Começar teste grátis", ok: "Começar a rolar", fail: "Tentar outra vez" }} />
      </View>
    </View>
  );
}

/** Subscrição com cobrança falhada: período de tolerância e botão para resolver. */
export function PaymentPendingScreen() {
  const { push } = useNav();
  const top = useTopInset();
  const later = useTimers();
  const [st, setSt] = useState<MorphState>("idle");
  const done = st === "ok";
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Top />
      <View style={[styles.body, { top: top + 64 }]}>
        <Animated.View entering={rise(0)}>
          <T s={34} w="800" ls={-0.035}>Subscrição</T>
        </Animated.View>
        <Animated.View entering={rise(1)} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 24 }}>
          <ProTag />
          <T s={17} w="700">Anual</T>
          <View style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: done ? color.success : color.accent }} />
            <T s={13} w="700" c={done ? color.success : color.accent}>{done ? "Ativa" : "Pagamento pendente"}</T>
          </View>
        </Animated.View>
        {!done ? (
          <Animated.View entering={rise(0, 100)} exiting={FadeOut.duration(200)} style={styles.card}>
            <T s={17} w="700">A App Store não conseguiu cobrar</T>
            <T s={15} lh={22} num c={color.support} style={{ marginTop: 6 }}>O cartão expirou. Mantens o Pro até 10 mar. enquanto tentamos de novo.</T>
            <View style={{ gap: 6, marginTop: 14 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <T s={13} c={color.text2}>Período de tolerância</T>
                <T s={13} w="700" num>faltam 7 de 16 dias</T>
              </View>
              <GrowBar pct={56} delay={400} />
            </View>
          </Animated.View>
        ) : (
          <Animated.View entering={ZoomIn.duration(350).easing(designEase)} style={[styles.card, { flexDirection: "row", alignItems: "center", gap: 12 }]}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: color.success, alignItems: "center", justifyContent: "center" }}>
              <Ico n="check" size={16} c={color.onAccent} sw={2.8} />
            </View>
            <View style={{ gap: 2 }}>
              <T s={16} w="700">Pagamento feito</T>
              <T s={13} num c={color.text2}>39,99 € · renova a 3 mar. 2028</T>
            </View>
          </Animated.View>
        )}
        <Animated.View entering={rise(2, 50)}>
          <Tap onPress={() => push({ name: "payments" })} scaleTo={0.98} style={[styles.row, { height: 56, marginTop: 14 }]}>
            <T s={16}>Pagamentos e recibos</T>
            <T s={14} num c={danger}>{done ? "" : "1 falhou"}</T>
          </Tap>
        </Animated.View>
      </View>
      <Animated.View entering={rise(0, 200)} style={[styles.bottom, { bottom: 40 }]}>
        {!done && (
          <MorphButton
            state={st}
            wide
            height={58}
            busyMs={1300}
            labels={{ idle: "Atualizar pagamento" }}
            onPress={() => {
              if (st !== "idle") return;
              setSt("busy");
              later(() => setSt("ok"), 1300);
            }}
          />
        )}
        <T s={13} c={color.text2} center>Abre a App Store. Nunca vemos o teu cartão.</T>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: "absolute", left: 8, right: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", zIndex: 2 },
  body: { position: "absolute", left: 16, right: 16 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 52, borderBottomWidth: 1, borderBottomColor: color.hairline },
  demoRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: "#2B352E", borderStyle: "dashed" },
  done: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  lou: { width: 128, height: 128, borderRadius: 64, backgroundColor: color.surface, overflow: "hidden" },
  failMsg: { position: "absolute", left: 16, right: 16, bottom: 176, gap: 4 },
  bottom: { position: "absolute", left: 16, right: 16, bottom: 44, alignItems: "center", gap: 14 },
  card: { marginTop: 18, padding: 16, borderRadius: 18, backgroundColor: color.surface },
});
