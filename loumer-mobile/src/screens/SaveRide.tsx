import { useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { useHideTabBar, useNav } from "../nav/nav";
import { rise } from "../theme/motion";
import { color, layout } from "../theme/tokens";
import { BigButton, Pill, ToggleRow } from "../ui/Design";
import { Back, T } from "../ui/Kit";
import { useTopInset } from "../ui/Screen";
import { useGarage } from "../state/garage";
import { useMyRides } from "../state/myRides";
import { FEELS, defaultTitle, rideDetails, saveRideDetails, type RideDetails } from "../state/rideDetails";
import { tracks } from "../data/demo";

/**
 * O formulário de uma volta, como no Strava: nome, descrição, a bike que levaste,
 * como correu e se fica só para ti. Serve no fim da gravação e para editar depois.
 */
export function RideForm({ rideId, onDone, cta = "Guardar volta" }: { rideId: number; onDone: () => void; cta?: string }) {
  const { push } = useNav();
  const garage = useGarage();
  const ride = useMyRides().find((r) => r.id === rideId);
  const saved = rideDetails(rideId);
  const track = ride?.runs[0] ? tracks.find((t) => t.id === ride.runs[0].trackId) : undefined;
  const auto = ride ? defaultTitle(ride.started, ride.mode, track?.name) : "";
  const [title, setTitle] = useState(saved.title ?? "");
  const [notes, setNotes] = useState(saved.notes ?? "");
  // A bike: a que escolheste antes, senão a primeira da garagem.
  const [bikeId, setBikeId] = useState<string | null>(saved.bikeId !== undefined ? saved.bikeId : (garage[0]?.id ?? null));
  const [feel, setFeel] = useState<RideDetails["feel"]>(saved.feel);
  const [priv, setPriv] = useState(!!saved.private);
  const save = () => {
    // O setup fica fotografado no momento: o da bike agora. Se a bike não mudou, mantém-se o que já estava guardado.
    const bike = garage.find((b) => b.id === bikeId);
    const setup = !bike ? undefined : saved.bikeId === bikeId && saved.setup ? saved.setup : { ...bike.setup };
    saveRideDetails(rideId, { title: title.trim() || undefined, notes: notes.trim() || undefined, bikeId, setup, feel, private: priv });
    onDone();
  };
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: layout.gutter, paddingBottom: 140 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)} style={{ gap: 6 }}>
          <T s={13} w="600" c={color.text2}>Nome</T>
          <TextInput value={title} onChangeText={setTitle} placeholder={auto} placeholderTextColor={color.text2} accessibilityLabel="Nome da volta" selectionColor={color.accent} style={styles.title} />
        </Animated.View>
        <Animated.View entering={rise(1)} style={{ gap: 6, marginTop: 22 }}>
          <T s={13} w="600" c={color.text2}>Descrição</T>
          <TextInput value={notes} onChangeText={setNotes} placeholder="Como estava a pista, o que mudaste, com quem foste…" placeholderTextColor="#4A554D" multiline accessibilityLabel="Descrição" selectionColor={color.accent} style={styles.notes} />
        </Animated.View>
        <Animated.View entering={rise(2)} style={{ gap: 10, marginTop: 24 }}>
          <T s={13} w="600" c={color.text2}>Bike</T>
          {garage.length ? (
            <>
            <View style={styles.pills}>
              {garage.map((b) => (
                <Pill key={b.id} label={b.name} on={bikeId === b.id} onPress={() => setBikeId(b.id)} />
              ))}
              <Pill label="Nenhuma" on={bikeId === null} onPress={() => setBikeId(null)} />
            </View>
            {bikeId && (
              <T s={13} lh={18} c={color.text2}>
                {saved.bikeId === bikeId && saved.setup ? "Fica o setup que guardaste com esta volta." : "Guarda-se com a volta o setup que a bike tem agora (pressões e suspensão)."}
              </T>
            )}
            </>
          ) : (
            <T s={15} c={color.support}>
              Ainda sem bikes.{" "}
              <T s={15} w="600" c={color.accent} onPress={() => push({ name: "addBike", modal: true })}>Adicionar bike</T>
            </T>
          )}
        </Animated.View>
        <Animated.View entering={rise(3)} style={{ gap: 10, marginTop: 24 }}>
          <T s={13} w="600" c={color.text2}>Como correu</T>
          <View style={styles.pills}>
            {FEELS.map((f, i) => (
              <Pill key={f} label={f} on={feel === i + 1} onPress={() => setFeel(feel === i + 1 ? undefined : ((i + 1) as RideDetails["feel"]))} />
            ))}
          </View>
        </Animated.View>
        <Animated.View entering={rise(4)} style={{ marginTop: 18 }}>
          <ToggleRow label="Só eu vejo esta volta" on={priv} onChange={setPriv} last />
          <T s={12} lh={17} c={color.text2}>Sem conta, tudo fica só neste telemóvel. Quando houver contas, as privadas não aparecem a ninguém.</T>
        </Animated.View>
      </ScrollView>
      <View style={styles.footer}>
        <BigButton label={cta} height={58} onPress={save} />
      </View>
    </View>
  );
}

/** Editar uma volta já guardada (aberto a partir da volta). */
export function EditRideScreen({ id }: { id: number }) {
  const { pop } = useNav();
  useHideTabBar(true);
  const top = useTopInset();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: top + 64 }}>
      <View style={[styles.bar, { top: top + 10 }]}>
        <Back bg="transparent" />
        <T s={17} w="700">Editar volta</T>
        <View style={{ width: 44 }} />
      </View>
      <RideForm rideId={id} onDone={pop} cta="Guardar alterações" />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { height: 50, borderBottomWidth: 2, borderBottomColor: color.accent, color: color.text, fontSize: 24, fontFamily: "Inter_800ExtraBold", padding: 0, outlineStyle: "none" } as object,
  notes: { minHeight: 84, borderRadius: 14, backgroundColor: color.surface, color: color.text, fontSize: 16, fontFamily: "Inter_500Medium", padding: 14, textAlignVertical: "top", outlineStyle: "none" } as object,
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bar: { position: "absolute", left: 12, right: 12, height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", zIndex: 2 },
  footer: { position: "absolute", left: layout.gutter, right: layout.gutter, bottom: 34 },
});
