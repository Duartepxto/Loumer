import { StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useNav } from "../nav/nav";
import { designEase, rise } from "../theme/motion";
import { color } from "../theme/tokens";
import { Medal } from "../ui/Art";
import { BigButton } from "../ui/Design";
import { GrowBar, Ring } from "../ui/Fx";
import { ModalTop, T } from "../ui/Kit";
import { useTopInset } from "../ui/Screen";

/** Uma conquista aberta em grande: a medalha salta, um anel espalha-se, e o próximo objetivo. */
export function AchievementScreen() {
  const { push, pop } = useNav();
  const top = useTopInset();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ModalTop />
      <View style={[styles.body, { top: top + 96 }]}>
        <View style={{ width: 168, height: 188 }}>
          <Ring style={StyleSheet.absoluteFill}>
            <Svg width={168} height={188} viewBox="0 0 66 74">
              <Path d="M33 2 63 19v36L33 72 3 55V19z" fill="none" stroke={color.text} strokeWidth={1} />
            </Svg>
          </Ring>
          <Animated.View entering={ZoomIn.delay(150).duration(600).easing(designEase)} style={StyleSheet.absoluteFill}>
            <Medal fill={color.text} label="3:40" size={168} textSize={17} />
          </Animated.View>
        </View>
        <Animated.View entering={rise(0, 600)}>
          <T s={13} w="700" c={color.accent} style={{ marginTop: 28 }}>Conquistada a 7 dez.</T>
        </Animated.View>
        <Animated.View entering={rise(1, 600)}>
          <T s={34} lh={36} w="800" ls={-0.035} center style={{ marginTop: 8 }}>Sub 3:40 no Vale</T>
        </Animated.View>
        <Animated.View entering={rise(2, 600)}>
          <T s={16} lh={23} c={color.support} center style={{ marginTop: 10 }}>
            Desceste a Linha do Vale em <T s={16} w="700" num>3:38,5</T>. Só 12 % dos riders lá chegaram.
          </T>
        </Animated.View>
      </View>
      <Animated.View entering={rise(0, 800)} style={styles.next}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <T s={14} w="600">A seguir: sub 3:30</T>
          <T s={14} num c={color.text2}>faltam 8,5 s</T>
        </View>
        <GrowBar pct={62} h={6} delay={1000} ms={900} />
      </Animated.View>
      <Animated.View entering={rise(0, 900)} style={styles.buttons}>
        <BigButton label="Partilhar" style={{ flex: 1 }} onPress={() => push({ name: "share", id: "conquista", modal: true })} />
        <BigButton
          label="Ver pista"
          kind="secondary"
          style={{ flex: 1 }}
          onPress={() => {
            pop();
            setTimeout(() => push({ name: "track", id: "linha-do-vale" }), 320);
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  next: { position: "absolute", left: 16, right: 16, bottom: 136, gap: 8 },
  buttons: { position: "absolute", left: 16, right: 16, bottom: 40, flexDirection: "row", gap: 10 },
});
