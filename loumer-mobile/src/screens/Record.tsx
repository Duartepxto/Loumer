import { useEffect, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutUp,
  ZoomIn,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { clock, num, rides, tracks } from "../data/demo";
import { useNav } from "../nav/nav";
import { useRecording } from "../state/recording";
import { timing } from "../theme/motion";
import { haptic } from "../theme/haptics";
import { color, layout, radius, space } from "../theme/tokens";
import { Button } from "../ui/Button";
import { DemoTag, Segmented } from "../ui/Controls";
import { Icon } from "../ui/Icon";
import { FailureBadge, ProcessSteps, SuccessBadge } from "../ui/ProcessSteps";
import { RollingNumber } from "../ui/RollingNumber";
import { useTopInset } from "../ui/Screen";
import { Sheet } from "../ui/Sheet";
import { Tap } from "../ui/Tap";
import { DrawPath, regionFor } from "../ui/Trace";
import { Txt } from "../ui/Txt";
import { Switch } from "./Explore";

const SAVE_STEPS = ["A parar o GPS", "A guardar 1 284 pontos", "A detetar pista e setores", "A calcular tempos e métricas"];

/* ---------- Pequenas peças ---------- */

function GpsBars({ strength = 3 }: { strength?: number }) {
  return (
    <View style={styles.bars} accessibilityLabel={`Sinal GPS ${strength} de 4`}>
      {[0, 1, 2, 3].map((i) => (
        <Animated.View
          key={i}
          entering={FadeIn.delay(i * 90)}
          style={[styles.bar, { height: 5 + i * 3.5, backgroundColor: i < strength ? color.success : color.surface3 }]}
        />
      ))}
    </View>
  );
}

function StatusPill({ paused }: { paused: boolean }) {
  const blink = useSharedValue(1);
  useEffect(() => {
    blink.value = withRepeat(withSequence(withTiming(0.3, { duration: 650 }), withTiming(1, { duration: 650 })), -1);
  }, [blink]);
  const dot = useAnimatedStyle(() => ({ opacity: blink.value }));
  const tint = paused ? color.warning : color.danger;
  return (
    <Animated.View key={paused ? "p" : "r"} entering={FadeIn.duration(200)} style={[styles.status, { backgroundColor: paused ? color.warningSoft : color.dangerSoft }]}>
      <Animated.View style={[styles.statusDot, { backgroundColor: tint }, dot]} />
      <Txt variant="overline" style={{ color: tint }}>
        {paused ? "EM PAUSA" : "A GRAVAR"}
      </Txt>
    </Animated.View>
  );
}

/** Botão grande de começar, com anéis que respiram devagar. */
function StartButton({ onPress, size }: { onPress: () => void; size: number }) {
  const breathe = useSharedValue(0);
  useEffect(() => {
    breathe.value = withRepeat(withTiming(1, { duration: 2400 }), -1, false);
  }, [breathe]);
  const ring1 = useAnimatedStyle(() => ({ opacity: 0.35 * (1 - breathe.value), transform: [{ scale: 1 + breathe.value * 0.32 }] }));
  const ring2 = useAnimatedStyle(() => {
    const v = (breathe.value + 0.5) % 1;
    return { opacity: 0.35 * (1 - v), transform: [{ scale: 1 + v * 0.32 }] };
  });
  return (
    <View style={{ width: size * 1.4, height: size * 1.4, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }, ring1]} />
      <Animated.View style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }, ring2]} />
      <Tap onPress={onPress} scaleTo={0.92} feedback="heavy" accessibilityLabel="Começar a gravar" style={[styles.start, { width: size, height: size, borderRadius: size / 2 }]}>
        <Icon name="record" size={34} tint={color.onAccent} strokeWidth={2.4} />
        <Txt variant="title3" style={{ color: color.onAccent, marginTop: 6 }}>
          Gravar
        </Txt>
      </Tap>
    </View>
  );
}

function Countdown({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    haptic.medium();
    if (n === 0) {
      haptic.success();
      onDone();
      return;
    }
    const t = setTimeout(() => setN((v) => v - 1), 850);
    return () => clearTimeout(t);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Tap onPress={onDone} feedback="none" scaleTo={1} style={styles.countdown} accessibilityLabel="Começar já">
      {n > 0 && (
        <Animated.View key={n} entering={ZoomIn.delay(90).springify().damping(14)} exiting={FadeOut.duration(80)}>
          <Txt style={styles.countNum} tabular accessibilityLiveRegion="assertive">
            {n}
          </Txt>
        </Animated.View>
      )}
      <Txt variant="callout" tone="text2">
        Toca para começar já
      </Txt>
    </Tap>
  );
}

function Metric({ label, value, unit, dim }: { label: string; value: string; unit?: string; dim?: boolean }) {
  return (
    <View style={[styles.metric, dim && { opacity: 0.45 }]}>
      <Txt variant="caption" tone="text2">
        {label}
      </Txt>
      <View style={styles.metricValue}>
        <Txt variant="title1" tabular>
          {value}
        </Txt>
        {unit && (
          <Txt variant="subhead" tone="text2">
            {unit}
          </Txt>
        )}
      </View>
    </View>
  );
}

/** Traçado da gravação em curso, com a posição atual a pulsar. */
function LiveTrace({ width, height }: { width: number; height: number }) {
  const rec = useRecording();
  const region = regionFor(tracks[0].points, width / height, 0.12);
  const k = region.w / width;
  const p = rec.trail[rec.trail.length - 1];
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1600 }), -1, false);
  }, [pulse]);
  const halo = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 2 }] }));
  const sx = ((p[0] - region.x) / region.w) * width;
  const sy = ((p[1] - region.y) / region.h) * height;
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`${region.x} ${region.y} ${region.w} ${region.h}`}>
        <DrawPath points={tracks[0].points} tint={color.surface3} width={3 * k} animate={false} />
        {rec.trail.length > 1 && <DrawPath points={rec.trail} tint={color.accent} width={4 * k} animate={false} />}
        <Circle cx={tracks[0].points[0][0]} cy={tracks[0].points[0][1]} r={4 * k} fill={color.success} />
      </Svg>
      <Animated.View style={[styles.here, { left: sx - 6, top: sy - 6, backgroundColor: color.accent }, halo]} />
      <View style={[styles.here, { left: sx - 6, top: sy - 6, backgroundColor: color.accent, borderWidth: 2, borderColor: color.text }]} />
    </View>
  );
}

/* ---------- Ecrã ---------- */

type Save = { open: boolean; step: number; state: "working" | "success" | "error" };

export function RecordScreen() {
  const rec = useRecording();
  const { push } = useNav();
  const top = useTopInset();
  const { width, height } = useWindowDimensions();
  const [confirm, setConfirm] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [save, setSave] = useState<Save>({ open: false, step: 0, state: "working" });

  const live = rec.phase === "recording" || rec.phase === "paused";
  const paused = rec.phase === "paused";

  const pauseTone = useSharedValue(0);
  useEffect(() => {
    pauseTone.value = withTiming(paused ? 1 : 0, timing(260));
  }, [paused, pauseTone]);
  const mainBtn = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(pauseTone.value, [0, 1], [color.surface2, color.accent]),
  }));

  const runSave = async (fail: boolean) => {
    setConfirm(false);
    setSave({ open: true, step: 0, state: "working" });
    for (let i = 0; i < SAVE_STEPS.length; i++) {
      setSave({ open: true, step: i, state: "working" });
      await new Promise((r) => setTimeout(r, 850 + Math.random() * 300));
      if (fail && i === 1) {
        haptic.error();
        setSave({ open: true, step: i, state: "error" });
        return;
      }
    }
    setSave({ open: true, step: SAVE_STEPS.length, state: "success" });
    haptic.success();
  };

  const finish = (open?: string) => {
    setSave((s) => ({ ...s, open: false }));
    setTimeout(() => {
      rec.dispatch({ type: "reset" });
      if (open) push({ name: "ride", id: open });
    }, 300);
  };

  const controlsBottom = layout.bottomInset - 8;
  const traceW = width - layout.gutter * 2;

  return (
    <View style={[styles.fill, { paddingTop: top + 8 }]}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        {live ? (
          <>
            <StatusPill paused={paused} />
            <View style={styles.gps}>
              <GpsBars strength={4} />
              <Txt variant="footnote" tone="text2" tabular>±4 m</Txt>
            </View>
          </>
        ) : (
          <>
            <Txt variant="largeTitle" accessibilityRole="header">Gravar</Txt>
            <DemoTag label="Simulação" />
          </>
        )}
      </View>

      {rec.phase === "idle" && (
        <Animated.View entering={FadeIn.duration(300)} exiting={FadeOutUp.duration(200)} style={styles.idle}>
          <View style={[styles.card, styles.gpsCard]}>
            <View style={styles.gpsIcon}>
              <Icon name="gps" size={20} tint={color.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="headline">Sinal GPS forte</Txt>
              <Txt variant="footnote" tone="text2">Precisão ±4 m · 14 satélites</Txt>
            </View>
            <GpsBars strength={4} />
          </View>
          <Segmented
            value={rec.mode}
            onChange={(mode) => rec.dispatch({ type: "mode", mode })}
            options={[
              { value: "descida", label: "Descida" },
              { value: "passeio", label: "Passeio completo" },
            ]}
          />
          <View style={styles.startArea}>
            <StartButton size={Math.min(176, height * 0.2)} onPress={() => rec.dispatch({ type: "countdown" })} />
          </View>
          <View style={styles.hints}>
            <View style={styles.hint}>
              <Icon name="info" size={16} tint={color.text2} />
              <Txt variant="footnote" tone="text2" style={{ flex: 1 }}>
                Podes bloquear o ecrã e guardar o telemóvel no bolso. O tempo antes da partida e depois da meta não conta para a pista.
              </Txt>
            </View>
            <View style={styles.hint}>
              <Icon name="flag" size={16} tint={color.text2} />
              <Txt variant="footnote" tone="text2" style={{ flex: 1 }}>
                Pista: deteção automática
              </Txt>
            </View>
          </View>
        </Animated.View>
      )}

      {rec.phase === "countdown" && <Countdown onDone={() => rec.dispatch({ type: "start" })} />}

      {live && (
        <Animated.View entering={FadeInDown.duration(380)} style={styles.live}>
          <View style={styles.elapsedRow}>
            <View>
              <Txt variant="caption" tone="text2">Tempo total</Txt>
              <Txt variant="title1" tabular>{clock(rec.elapsed)}</Txt>
            </View>
            {rec.detected ? (
              <Animated.View entering={FadeIn.duration(400)} style={styles.detected}>
                <Txt variant="caption" tone="text2" align="right">PISTA DETETADA</Txt>
                <Txt variant="headline" align="right">{tracks[0].name}</Txt>
                <View style={styles.sectorTrack}>
                  {tracks[0].sectors.map((s, i) => (
                    <View key={s.name} style={[styles.sectorSeg, { backgroundColor: i < rec.sector ? color.accent : i === rec.sector ? color.text : color.surface3 }]} />
                  ))}
                </View>
                <Txt variant="caption" tone="text2" align="right" tabular>
                  Setor {rec.sector + 1} de {tracks[0].sectors.length}
                </Txt>
              </Animated.View>
            ) : (
              <Txt variant="footnote" tone="text3" align="right">À procura de pista…</Txt>
            )}
          </View>

          <View style={styles.speed}>
            {paused ? (
              <Animated.View entering={FadeIn.duration(200)} style={{ alignItems: "center" }}>
                <Txt variant="displaySm" style={{ color: color.warning }}>Em pausa</Txt>
                <Txt variant="callout" tone="text2" tabular>há {clock(rec.pausedFor)}</Txt>
              </Animated.View>
            ) : (
              <>
                <RollingNumber value={Math.round(rec.speed)} variant="display" accessibilityLabel={`${Math.round(rec.speed)} quilómetros por hora`} />
                <Txt variant="headline" tone="text2">km/h · máx {num(rec.maxSpeed)}</Txt>
              </>
            )}
          </View>

          <View style={styles.grid}>
            <Metric label="Distância" value={num(rec.distanceM / 1000, 2)} unit="km" dim={paused} />
            <Metric label="Altitude" value={`${rec.altitude}`} unit="m" dim={paused} />
            <Metric label="Desnível" value={rec.drop > 0 ? `−${rec.drop}` : "0"} unit="m" dim={paused} />
            <Metric label="Em movimento" value={clock(rec.moving)} dim={paused} />
          </View>

          <View style={[styles.card, { padding: 0, overflow: "hidden", flex: 1, minHeight: 80, maxHeight: 150 }]}>
            <LiveTrace width={traceW} height={Math.min(150, Math.max(80, height - 690))} />
          </View>
        </Animated.View>
      )}

      {live && (
        <Animated.View entering={FadeInDown.delay(120).duration(380)} style={[styles.controls, { bottom: controlsBottom }]}>
          <View style={{ alignItems: "center", gap: 6 }}>
            <Tap
              onPress={() => {
                haptic.warning();
                setConfirm(true);
              }}
              scaleTo={0.9}
              feedback="none"
              accessibilityLabel="Terminar gravação"
              style={styles.stop}
            >
              <Icon name="stop" size={24} tint={color.danger} />
            </Tap>
            <Txt variant="caption" tone="text2">Terminar</Txt>
          </View>
          <Tap
            onPress={() => rec.dispatch({ type: paused ? "resume" : "pause" })}
            scaleTo={0.96}
            feedback="medium"
            accessibilityLabel={paused ? "Retomar gravação" : "Pausar gravação"}
            style={{ flex: 1 }}
          >
            <Animated.View style={[styles.main, mainBtn]}>
              <Animated.View key={paused ? "resume" : "pause"} entering={FadeInDown.duration(200)} style={styles.mainRow}>
                <Icon name={paused ? "play" : "pause"} size={24} tint={paused ? color.onAccent : color.text} strokeWidth={2.6} />
                <Txt variant="title3" style={{ color: paused ? color.onAccent : color.text }}>
                  {paused ? "Retomar" : "Pausar"}
                </Txt>
              </Animated.View>
            </Animated.View>
          </Tap>
        </Animated.View>
      )}

      {/* Confirmação antes de terminar. */}
      <Sheet visible={confirm} onClose={() => setConfirm(false)}>
        <View style={{ gap: space.lg }}>
          <View style={{ gap: 6 }}>
            <Txt variant="title2">Terminar descida?</Txt>
            <Txt variant="callout" tone="text2">
              A gravação fica guardada no telemóvel. Depois podes marcar a partida, a meta e os setores no mapa.
            </Txt>
          </View>
          <View style={styles.summary}>
            <View style={styles.sumItem}>
              <Txt variant="caption" tone="text2">Tempo total</Txt>
              <Txt variant="title3" tabular>{clock(rec.elapsed)}</Txt>
            </View>
            <View style={styles.sumItem}>
              <Txt variant="caption" tone="text2">Distância</Txt>
              <Txt variant="title3" tabular>{num(rec.distanceM / 1000, 2)} km</Txt>
            </View>
            <View style={styles.sumItem}>
              <Txt variant="caption" tone="text2">Vel. máx.</Txt>
              <Txt variant="title3" tabular>{num(rec.maxSpeed)}</Txt>
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <Button label="Terminar e guardar" icon="check" size="lg" onPress={() => runSave(failNext)} />
            <Button label="Continuar a gravar" variant="secondary" size="lg" onPress={() => setConfirm(false)} />
          </View>
          <Tap onPress={() => setFailNext((v) => !v)} feedback="select" style={styles.demoRow} accessibilityRole="switch" accessibilityState={{ checked: failNext }}>
            <View style={{ flex: 1 }}>
              <Txt variant="footnote" style={{ fontWeight: "600" }}>Simular falha ao guardar</Txt>
              <Txt variant="caption" tone="text3">Só na demonstração, para ver o estado de erro</Txt>
            </View>
            <Switch on={failNext} />
          </Tap>
        </View>
      </Sheet>

      {/* Guardar: passos, depois sucesso ou erro. Não fecha enquanto trabalha. */}
      <Sheet visible={save.open} onClose={() => save.state !== "working" && finish()} dismissable={save.state !== "working"}>
        {save.state === "success" ? (
          <Animated.View entering={FadeIn.duration(250)} style={styles.result}>
            <SuccessBadge />
            <Animated.View entering={FadeInDown.delay(220).duration(320)} style={{ alignItems: "center", gap: 4 }}>
              <Txt variant="title2">Descida guardada</Txt>
              <Txt variant="callout" tone="text2" align="center">
                {tracks[0].name} · {clock(rides[0].trackTime ?? 0, true)} na pista
              </Txt>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(320).duration(320)} style={styles.resultBtns}>
              <Button label="Ver descida" size="lg" onPress={() => finish(rides[0].id)} style={{ flex: 1 }} />
              <Button label="Concluir" variant="secondary" size="lg" onPress={() => finish()} style={{ flex: 1 }} />
            </Animated.View>
          </Animated.View>
        ) : save.state === "error" ? (
          <Animated.View entering={FadeIn.duration(250)} style={styles.result}>
            <FailureBadge />
            <View style={{ alignItems: "center", gap: 4 }}>
              <Txt variant="title2">Não foi possível guardar</Txt>
              <Txt variant="callout" tone="text2" align="center">
                Sem espaço suficiente no telemóvel (simulado). A gravação continua segura em memória.
              </Txt>
            </View>
            <View style={{ alignSelf: "stretch" }}>
              <ProcessSteps steps={SAVE_STEPS} current={save.step} failed />
            </View>
            <View style={styles.resultBtns}>
              <Button label="Tentar de novo" icon="check" size="lg" onPress={() => { setFailNext(false); runSave(false); }} style={{ flex: 1 }} />
              <Button
                label="Voltar"
                variant="secondary"
                size="lg"
                onPress={() => {
                  setSave((s) => ({ ...s, open: false }));
                  if (rec.phase === "recording") rec.dispatch({ type: "pause" });
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Animated.View>
        ) : (
          <View style={{ gap: space.xl, paddingBottom: space.xs }}>
            <View style={{ gap: 4 }}>
              <Txt variant="title2">A guardar descida</Txt>
              <Txt variant="callout" tone="text2">Não feches a app. Demora só alguns segundos.</Txt>
            </View>
            <ProcessSteps steps={SAVE_STEPS} current={save.step} />
            <SaveProgress step={save.step} total={SAVE_STEPS.length} />
          </View>
        )}
      </Sheet>
    </View>
  );
}

function SaveProgress({ step, total }: { step: number; total: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(80, withTiming((step + 0.7) / total, { duration: 800 }));
  }, [step, total, w]);
  const style = useAnimatedStyle(() => ({ width: `${Math.min(1, w.value) * 100}%` }));
  return (
    <View style={styles.progress}>
      <Animated.View style={[styles.progressFill, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: layout.gutter,
    minHeight: 48,
  },
  idle: { flex: 1, paddingHorizontal: layout.gutter, gap: space.md, paddingTop: space.sm, paddingBottom: layout.bottomInset },
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.xl,
    padding: space.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.hairline,
  },
  gpsCard: { flexDirection: "row", alignItems: "center", gap: 12 },
  gpsIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.successSoft, alignItems: "center", justifyContent: "center" },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 2.5, height: 16 },
  bar: { width: 4, borderRadius: 1.5 },
  startArea: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 200 },
  ring: { position: "absolute", borderWidth: 2, borderColor: color.accent },
  start: {
    backgroundColor: color.accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: color.accent,
    shadowOpacity: 0.45,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  hints: { gap: 10 },
  hint: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  countdown: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingBottom: layout.bottomInset },
  countNum: { fontSize: 160, lineHeight: 170, fontWeight: "800", color: color.accent, letterSpacing: -6 },
  status: { flexDirection: "row", alignItems: "center", gap: 8, height: 30, paddingHorizontal: 12, borderRadius: radius.pill },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  gps: { flexDirection: "row", alignItems: "center", gap: 8 },
  live: { flex: 1, paddingHorizontal: layout.gutter, paddingTop: space.md, gap: space.lg, paddingBottom: layout.bottomInset + 96 },
  elapsedRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  detected: { alignItems: "flex-end", gap: 3 },
  sectorTrack: { flexDirection: "row", gap: 3, width: 120, marginVertical: 3 },
  sectorSeg: { flex: 1, height: 4, borderRadius: 2 },
  speed: { alignItems: "center", gap: 0, minHeight: 130, justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: space.md },
  metric: { width: "50%", gap: 2 },
  metricValue: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  here: { position: "absolute", width: 12, height: 12, borderRadius: 6 },
  controls: { position: "absolute", left: layout.gutter, right: layout.gutter, flexDirection: "row", alignItems: "flex-start", gap: 28 },
  stop: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: color.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,95,87,0.35)",
  },
  main: { height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
  mainRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  summary: { flexDirection: "row", backgroundColor: color.surface, borderRadius: radius.lg, padding: space.md },
  sumItem: { flex: 1, gap: 2 },
  demoRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: space.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  result: { alignItems: "center", gap: space.lg, paddingTop: space.sm },
  resultBtns: { flexDirection: "row", gap: 10, alignSelf: "stretch" },
  progress: { height: 4, borderRadius: 2, backgroundColor: color.surface2, overflow: "hidden" },
  progressFill: { height: 4, borderRadius: 2, backgroundColor: color.accent },
});
