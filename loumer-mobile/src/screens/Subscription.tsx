import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { timeColor } from "../theme/sectors";
import { BigButton } from "../ui/Design";
import { Demo, Ico, Page, ProTag, T } from "../ui/Kit";
import { Spinner, danger } from "../ui/Morph";
import { Sheet } from "../ui/Sheet";
import { Tap } from "../ui/Tap";

/** A subscrição ativa: preço, o que já usaste, e cancelar (com confirmação). */
export function SubscriptionScreen() {
  const { push } = useNav();
  const [ask, setAsk] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const stCol = cancelled ? color.accent : color.success;
  return (
    <>
      <Page backBg="transparent" right={<Demo />}>
        <View style={{ paddingHorizontal: 16 }}>
          <Animated.View entering={rise(0)}>
            <T s={34} w="800" ls={-0.035}>Subscrição</T>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 24 }}>
              <ProTag />
              <T s={17} w="700">Anual</T>
              <View style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: stCol }} />
                <T s={13} w="600" c={stCol}>{cancelled ? "Termina a 3 mar." : "Ativa"}</T>
              </View>
            </View>
          </Animated.View>
          <Animated.View entering={rise(1)}>
            <T s={44} lh={46} w="800" ls={-0.04} num style={{ marginTop: 14 }}>
              39,99 €<T s={17} w="600" c={color.text2}> / ano</T>
            </T>
            <T s={15} num c={color.support} style={{ marginTop: 8 }}>{cancelled ? "Não renova. Pro até 3 de março de 2027" : "Renova a 3 de março de 2027"}</T>
          </Animated.View>
          <Animated.View entering={rise(2)} style={styles.stats}>
            {[["112", "Fantasmas", color.text], ["3", "Mapas offline", color.text], ["−9,6 s", "No Vale, desde jan.", timeColor.pb]].map(([v, l, c]) => (
              <View key={l} style={{ flex: 1, gap: 2 }}>
                <T s={20} w="700" num c={c}>{v}</T>
                <T s={12} c={color.text2}>{l}</T>
              </View>
            ))}
          </Animated.View>
          <Animated.View entering={rise(3)} style={{ marginTop: 10 }}>
            <Tap onPress={() => push({ name: "plans" })} scaleTo={0.98} style={styles.row}>
              <T s={16}>Mudar de plano</T>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <T s={15} c={color.text2}>Mensal · 5,99 €</T>
                <Ico n="chevron" size={14} c={color.text2} />
              </View>
            </Tap>
            <View style={styles.row}>
              <T s={16}>Pagamento</T>
              <T s={15} c={color.text2}>App Store</T>
            </View>
            <Tap onPress={() => push({ name: "payments" })} scaleTo={0.98} style={styles.row}>
              <T s={16}>Pagamentos e recibos</T>
              <Ico n="chevron" size={14} c={color.text2} />
            </Tap>
            {!cancelled ? (
              <Tap onPress={() => setAsk(true)} scaleTo={0.98} style={{ height: 56, justifyContent: "center" }}>
                <T s={16} w="600" c={danger}>Cancelar subscrição</T>
              </Tap>
            ) : (
              <Animated.View entering={rise(0)}>
                <Tap onPress={() => push({ name: "payment", id: "A" })} scaleTo={0.98} style={{ height: 56, justifyContent: "center" }}>
                  <T s={16} w="600" c={color.accent}>Voltar a ativar</T>
                </Tap>
              </Animated.View>
            )}
            <T s={13} lh={19} c={color.text2} style={{ marginTop: 4 }}>Ao cancelar, o Pro fica ativo até 3 mar. 2027. No Android, gere em Google Play.</T>
          </Animated.View>
        </View>
      </Page>
      <Sheet visible={ask} onClose={() => setAsk(false)}>
        <T s={22} w="800" ls={-0.02}>Cancelar o Pro?</T>
        <T s={15} lh={22} c={color.support} style={{ marginTop: 8 }}>Continuas com Pro até 3 mar. 2027. Depois perdes o fantasma, a análise avançada e os 3 mapas offline.</T>
        <View style={{ gap: 10, marginTop: 22 }}>
          <BigButton label="Manter o Pro" onPress={() => setAsk(false)} />
          <Tap
            onPress={() => {
              setAsk(false);
              setCancelled(true);
            }}
            scaleTo={0.97}
            style={{ height: 48, alignItems: "center", justifyContent: "center" }}
          >
            <T s={16} w="600" c={color.support}>Cancelar mesmo assim</T>
          </Tap>
        </View>
      </Sheet>
    </>
  );
}

type Pay = { id: string; name: string; date: string; amt: string; st: "pago" | "reemb" | "falhou" };
const y26: Pay[] = [
  { id: "a", name: "Pro anual", date: "3 mar.", amt: "39,99 €", st: "pago" },
  { id: "b", name: "Pro mensal", date: "3 fev.", amt: "5,99 €", st: "reemb" },
  { id: "c", name: "Pro mensal", date: "3 jan.", amt: "5,99 €", st: "pago" },
];
const y25: Pay[] = [
  { id: "d", name: "Pro mensal", date: "4 dez.", amt: "5,99 €", st: "pago" },
  { id: "e", name: "Pro mensal", date: "3 dez.", amt: "5,99 €", st: "falhou" },
];
const stLabel = { pago: ["Pago", color.success], reemb: ["Reembolsado", color.text2], falhou: ["Falhou", danger] } as const;

/** Histórico de pagamentos com recibos a "descarregar" (simulado). */
export function PaymentsScreen() {
  const [dl, setDl] = useState<Record<string, "busy" | "done">>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const get = (id: string) => {
    if (dl[id]) return;
    setDl((d) => ({ ...d, [id]: "busy" }));
    timers.current.push(
      setTimeout(() => setDl((d) => ({ ...d, [id]: "done" })), 1200),
      setTimeout(
        () =>
          setDl((d) => {
            const n = { ...d };
            delete n[id];
            return n;
          }),
        3200,
      ),
    );
  };
  const row = (p: Pay, i: number, base: number) => {
    const s = dl[p.id];
    const [lab, dot] = stLabel[p.st];
    return (
      <Animated.View key={p.id} entering={rise(0, base + i * 50)} style={styles.pay}>
        <View style={{ flex: 1, gap: 3 }}>
          <T s={15} w="600">{p.name}</T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot }} />
            <T s={13} num c={color.text2}>{lab} · {p.date}</T>
          </View>
        </View>
        <T s={16} w="700" num c={p.st === "pago" ? color.text : color.text2} style={p.st !== "pago" ? { textDecorationLine: "line-through" } : undefined}>{p.amt}</T>
        <Tap onPress={() => get(p.id)} scaleTo={0.9} accessibilityLabel={`Descarregar recibo de ${p.date}`} style={[styles.dl, { backgroundColor: s === "done" ? color.accent : color.surface }]}>
          {!s && <Ico n="download" size={16} c={color.support} />}
          {s === "busy" && <Spinner size={16} tint={color.support} />}
          {s === "done" && (
            <Animated.View entering={ZoomIn.duration(300).easing(designEase)}>
              <Ico n="check" size={16} c={color.onAccent} sw={2.6} />
            </Animated.View>
          )}
        </Tap>
      </Animated.View>
    );
  };
  return (
    <Page backBg="transparent" right={<Demo />}>
      <View style={{ paddingHorizontal: 16 }}>
        <Animated.View entering={rise(0)}>
          <T s={34} w="800" ls={-0.035}>Pagamentos</T>
        </Animated.View>
        <Animated.View entering={rise(1)} style={{ gap: 4, marginTop: 22 }}>
          <T s={13} w="600" c={color.text2}>Próximo pagamento</T>
          <T s={44} lh={46} w="800" ls={-0.04} num>39,99 €</T>
          <T s={15} num c={color.support}>3 de março de 2027 · Apple Pay pela App Store</T>
        </Animated.View>
        <Animated.View entering={rise(2)} style={styles.stats}>
          {[["51,97 €", "Pago desde 2025"], ["5,99 €", "Reembolsado"]].map(([v, l]) => (
            <View key={l} style={{ flex: 1, gap: 2 }}>
              <T s={20} w="700" num>{v}</T>
              <T s={12} c={color.text2}>{l}</T>
            </View>
          ))}
        </Animated.View>
        <Animated.View entering={rise(0, 140)}>
          <T s={13} w="600" c={color.text2} style={{ marginTop: 26, marginBottom: 4 }}>2026</T>
        </Animated.View>
        {y26.map((p, i) => row(p, i, 180))}
        <Animated.View entering={rise(0, 340)}>
          <T s={13} w="600" c={color.text2} style={{ marginTop: 24, marginBottom: 4 }}>2025</T>
        </Animated.View>
        {y25.map((p, i) => row(p, i, 380))}
        <Animated.View entering={rise(0, 500)}>
          <T s={13} lh={19} c={color.text2} style={{ marginTop: 16 }}>As faturas oficiais são emitidas pela App Store ou pelo Google Play.</T>
        </Animated.View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", gap: 12, marginTop: 22, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.hairline },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 56, borderBottomWidth: 1, borderBottomColor: color.hairline },
  pay: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, borderBottomWidth: 1, borderBottomColor: color.hairline },
  dl: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
