import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { saveSetup, useSetup, type BikeSetup } from "../state/setup";
import { BigButton } from "../ui/Design";
import { Demo, Page, T, Toast } from "../ui/Kit";
import { SetupFields, changes } from "../ui/SetupFields";

const names: Record<string, string> = { bisonte: "Bisonte", lince: "Lince" };

/**
 * Setup de uma bike: pressão de cada pneu e afinação da forqueta e do amortecedor (ar ou mola).
 * Ao mexer, aparece "Guardar setup" em baixo; a Garagem mostra logo os valores novos.
 */
export function SetupScreen({ id = "bisonte" }: { id?: string }) {
  const saved = useSetup(id);
  const [draft, setDraft] = useState<BikeSetup>(saved);
  const [toast, setToast] = useState(false);
  const dirty = changes(draft, saved);

  const tyresOk = draft.frontPsi >= 15 && draft.frontPsi <= 35 && draft.rearPsi >= 15 && draft.rearPsi <= 40;

  const save = () => {
    saveSetup(id, draft);
    setToast(true);
    setTimeout(() => setToast(false), 1800);
  };

  return (
    <View style={{ flex: 1 }}>
      <Page
        title="Setup"
        right={<Demo />}
        footer={
          dirty > 0 ? (
            <Animated.View entering={FadeInDown.duration(260)} exiting={FadeOutDown.duration(200)} style={{ gap: 8 }}>
              <LinearGradient pointerEvents="none" colors={["rgba(11,15,12,0)", color.bg]} locations={[0, 0.35]} style={styles.fade} />
              <T s={13} center num c={tyresOk ? color.text2 : color.accent}>
                {tyresOk ? (dirty === 1 ? "1 alteração por guardar" : `${dirty} alterações por guardar`) : "Pressão dos pneus fora do intervalo seguro"}
              </T>
              <BigButton label="Guardar setup" height={56} onPress={save} />
            </Animated.View>
          ) : undefined
        }
      >
        <View style={{ paddingHorizontal: 16 }}>
          <Animated.View entering={rise(0)}>
            <T s={34} w="800" italic ls={-0.04}>{names[id] ?? "A tua bike"}</T>
            <T s={14} c={color.support} style={{ marginTop: 4 }}>Pressões e afinação da suspensão. Fica guardado com a bike.</T>
          </Animated.View>
          <SetupFields value={draft} before={saved} onChange={setDraft} />
          <T s={12} lh={17} c={color.text2} style={{ marginTop: 24 }}>
            Valores de exemplo. Confirma sempre as indicações do fabricante da forqueta, do amortecedor e dos pneus.
          </T>
        </View>
      </Page>
      {toast && <Toast text="Setup guardado" top={120} />}
    </View>
  );
}

const styles = StyleSheet.create({
  fade: { position: "absolute", left: -16, right: -16, top: -70, bottom: -40 },
});
