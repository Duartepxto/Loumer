import { useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { bike, type Setup } from "../data/demo";
import { stagger } from "../theme/motion";
import { haptic } from "../theme/haptics";
import { color, layout, radius, space } from "../theme/tokens";
import { ActionButton, type Task } from "../ui/ActionButton";
import { BikeStage } from "../ui/BikeStage";
import { cardStyle } from "../ui/Cards";
import { Badge, DemoTag, SectionHeader } from "../ui/Controls";
import { Icon } from "../ui/Icon";
import { RollingNumber } from "../ui/RollingNumber";
import { StackScreen } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { Txt } from "../ui/Txt";

type Field = { key: keyof Setup; label: string; unit: string; min: number; max: number; hint?: string };

const groups: { title: string; fields: Field[] }[] = [
  {
    title: "Pneus",
    fields: [
      { key: "frontPsi", label: "Frente", unit: "psi", min: 10, max: 45, hint: "Intervalo seguro 15–35" },
      { key: "rearPsi", label: "Trás", unit: "psi", min: 10, max: 45, hint: "Intervalo seguro 15–40" },
    ],
  },
  {
    title: "Forqueta",
    fields: [
      { key: "forkPsi", label: "Pressão", unit: "psi", min: 50, max: 140 },
      { key: "forkSag", label: "SAG", unit: "%", min: 10, max: 35 },
      { key: "forkRebound", label: "Rebound", unit: "cliques", min: 0, max: 18, hint: "A contar do fechado" },
      { key: "forkLsc", label: "Compressão baixa", unit: "cliques", min: 0, max: 15 },
    ],
  },
  {
    title: "Amortecedor",
    fields: [
      { key: "shockSag", label: "SAG", unit: "%", min: 20, max: 40 },
      { key: "shockRebound", label: "Rebound", unit: "cliques", min: 0, max: 18 },
      { key: "shockLsc", label: "Compressão baixa", unit: "cliques", min: 0, max: 15 },
    ],
  },
];

function StepButton({ icon, onPress, disabled, label }: { icon: "plus" | "minus"; onPress: () => void; disabled: boolean; label: string }) {
  return (
    <Tap onPress={onPress} disabled={disabled} feedback="none" scaleTo={0.86} hitSlop={6} accessibilityLabel={label} style={styles.step}>
      <Icon name={icon} size={18} tint={color.text} strokeWidth={2.4} />
    </Tap>
  );
}

function Stepper({ field, value, original, onChange }: { field: Field; value: number; original: number; onChange: (v: number) => void }) {
  const changed = value !== original;
  const set = (v: number) => {
    const next = Math.max(field.min, Math.min(field.max, v));
    if (next !== value) haptic.select();
    else haptic.warning();
    onChange(next);
  };
  return (
    <View style={styles.stepper} accessibilityRole="adjustable" accessibilityLabel={`${field.label}, ${value} ${field.unit}`}>
      <View style={{ flex: 1, gap: 1 }}>
        <View style={styles.inline}>
          <Txt variant="callout">{field.label}</Txt>
          {changed && (
            <Animated.View entering={FadeInDown.duration(160)} style={styles.changedDot} />
          )}
        </View>
        <Txt variant="caption" tone="text3">{changed ? `Antes: ${original} ${field.unit}` : field.hint ?? `${field.min}–${field.max} ${field.unit}`}</Txt>
      </View>
      <StepButton icon="minus" label={`Diminuir ${field.label}`} disabled={value <= field.min} onPress={() => set(value - 1)} />
      <View style={styles.value}>
        <RollingNumber value={value} variant="title2" tint={changed ? color.accent : color.text} />
        <Txt variant="caption" tone="text2">{field.unit === "cliques" ? "cl." : field.unit}</Txt>
      </View>
      <StepButton icon="plus" label={`Aumentar ${field.label}`} disabled={value >= field.max} onPress={() => set(value + 1)} />
    </View>
  );
}

const enter = (i: number) => FadeInDown.delay(220 + i * stagger * 1.6).duration(420);

export function SetupScreen() {
  const { width } = useWindowDimensions();
  const [saved, setSaved] = useState<Setup>(bike.setup);
  const [draft, setDraft] = useState<Setup>(bike.setup);
  const dirty = (Object.keys(draft) as (keyof Setup)[]).filter((k) => draft[k] !== saved[k]).length;

  const task: Task = async (step) => {
    step(0);
    await new Promise((r) => setTimeout(r, 700));
    if (draft.frontPsi < 15 || draft.frontPsi > 35) throw new Error(`Pressão da frente fora do intervalo seguro (15–35 psi). Está em ${draft.frontPsi} psi.`);
    if (draft.rearPsi < 15 || draft.rearPsi > 40) throw new Error(`Pressão de trás fora do intervalo seguro (15–40 psi). Está em ${draft.rearPsi} psi.`);
    step(1);
    await new Promise((r) => setTimeout(r, 800));
    step(2);
    await new Promise((r) => setTimeout(r, 500));
  };

  return (
    <StackScreen
      title="Setup"
      threshold={260}
      right={<DemoTag label="Demo" />}
      footer={
        dirty > 0 ? (
          <Animated.View entering={FadeInDown.springify().damping(18)} exiting={FadeOutDown.duration(200)} style={styles.footer} pointerEvents="box-none">
            <LinearGradient colors={["rgba(10,13,15,0)", color.bg]} locations={[0, 0.25]} style={StyleSheet.absoluteFill} pointerEvents="none" />
            <Txt variant="caption" tone="text2" align="center">
              {dirty === 1 ? "1 alteração por guardar" : `${dirty} alterações por guardar`}
            </Txt>
            <ActionButton
              label="Guardar setup"
              icon="check"
              steps={["A validar valores…", "A guardar setup…", "A atualizar garagem…"]}
              task={task}
              successLabel="Setup guardado"
              onSuccess={() => setTimeout(() => setSaved(draft), 1400)}
            />
          </Animated.View>
        ) : null
      }
    >
      {() => (
        <>
          <View>
            <BikeStage width={width} height={320} interactive />
            <View style={styles.hint} pointerEvents="none">
              <Txt variant="caption" tone="text3">Arrasta sobre a bicicleta para mudar a luz</Txt>
            </View>
          </View>
          <View style={styles.body}>
            <Animated.View entering={enter(0)} style={{ gap: 4 }}>
              <Txt variant="largeTitle">{bike.name}</Txt>
              <Txt variant="callout" tone="text2">{bike.kind} · {bike.travel}</Txt>
            </Animated.View>

            {groups.map((g, gi) => (
              <Animated.View key={g.title} entering={enter(gi + 1)} style={{ gap: space.sm }}>
                <SectionHeader title={g.title} />
                <View style={[cardStyle.card, { paddingVertical: 4 }]}>
                  {g.fields.map((f, i) => (
                    <View key={f.key} style={i > 0 && styles.line}>
                      <Stepper
                        field={f}
                        value={draft[f.key]}
                        original={saved[f.key]}
                        onChange={(v) => setDraft((d) => ({ ...d, [f.key]: v }))}
                      />
                    </View>
                  ))}
                </View>
              </Animated.View>
            ))}

            <Animated.View entering={enter(5)} style={[cardStyle.card, styles.assistant]}>
              <View style={styles.inline}>
                <View style={styles.sparkle}>
                  <Icon name="sparkle" size={18} tint={color.accent} />
                </View>
                <Txt variant="headline" style={{ flex: 1 }}>Assistente de setup</Txt>
                <Badge label="Em breve" />
              </View>
              <Txt variant="footnote" tone="text2">
                Diz o que sentes num setor e o assistente usa o teu setup para sugerir ajustes.
              </Txt>
              <View style={styles.prompt}>
                <Txt variant="callout" tone="text3" style={{ flex: 1 }}>“Sinto a bicicleta dura no setor de pedra…”</Txt>
                <View style={styles.send}>
                  <Icon name="chevronRight" size={16} tint={color.text3} strokeWidth={2.4} />
                </View>
              </View>
            </Animated.View>

            {dirty === 0 && (
              <Txt variant="caption" tone="text3" align="center">
                Os valores são exemplos. Confirma sempre as indicações do fabricante.
              </Txt>
            )}
          </View>
        </>
      )}
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: layout.gutter, gap: space.xl, marginTop: -space.sm },
  hint: { position: "absolute", bottom: 26, left: 0, right: 0, alignItems: "center" },
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: space.md, paddingVertical: 12 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  changedDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.accent },
  step: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.surface2, alignItems: "center", justifyContent: "center" },
  value: { minWidth: 58, alignItems: "center" },
  assistant: { padding: space.md, gap: 10 },
  sparkle: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.accentSoft, alignItems: "center", justifyContent: "center" },
  prompt: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: radius.lg, backgroundColor: color.surface2 },
  send: { width: 28, height: 28, borderRadius: 14, backgroundColor: color.surface3, alignItems: "center", justifyContent: "center" },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingBottom: layout.bottomInset - 6, paddingHorizontal: layout.gutter, paddingTop: 34, gap: 8 },
});
