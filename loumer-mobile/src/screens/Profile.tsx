import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import { bike, clock, num, tracks, user } from "../data/demo";
import { useNav } from "../nav/nav";
import { useZoomOpen } from "../nav/useZoomOpen";
import { stagger } from "../theme/motion";
import { color, elevation, layout, radius, space } from "../theme/tokens";
import { BikeStage } from "../ui/BikeStage";
import { Button, IconButton } from "../ui/Button";
import { cardStyle } from "../ui/Cards";
import { Badge, DemoTag, SectionHeader } from "../ui/Controls";
import { Icon, type IconName } from "../ui/Icon";
import { CountUp } from "../ui/RollingNumber";
import { TabScreen } from "../ui/Screen";
import { Tap } from "../ui/Tap";
import { Txt } from "../ui/Txt";

const enter = (i: number) => FadeInDown.delay(120 + i * stagger * 1.6).duration(420);

function Row({ icon, label, value, last }: { icon: IconName; label: string; value?: string; last?: boolean }) {
  return (
    <Tap style={[styles.row, !last && styles.rowLine]} scaleTo={0.99}>
      <View style={styles.rowIcon}>
        <Icon name={icon} size={17} tint={color.text} />
      </View>
      <Txt variant="callout" style={{ flex: 1 }}>{label}</Txt>
      {value && <Txt variant="callout" tone="text2">{value}</Txt>}
      <Icon name="chevronRight" size={15} tint={color.text3} strokeWidth={2.2} />
    </Tap>
  );
}

export function ProfileScreen() {
  const { push } = useNav();
  const garage = useZoomOpen();
  const { width } = useWindowDimensions();
  const inner = width - layout.gutter * 2;
  const records = tracks.slice(0, 3);

  return (
    <TabScreen title="Perfil" right={<IconButton icon="gear" label="Definições" background={color.surface2} size={38} />}>
      <View style={styles.body}>
        <Animated.View entering={enter(0)} style={styles.header}>
          <LinearGradient colors={["#FF9C7E", "#E4583A"]} style={styles.avatar}>
            <Txt variant="title1" style={{ color: color.onAccent }}>{user.initials}</Txt>
          </LinearGradient>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title2">{user.name}</Txt>
            <Txt variant="footnote" tone="text2">{user.place} · {user.discipline}</Txt>
          </View>
          <Button label="Editar" variant="secondary" size="sm" />
        </Animated.View>

        <Animated.View entering={enter(1)} style={[cardStyle.card, styles.stats]}>
          <View style={styles.stat}>
            <Txt variant="caption" tone="text2">Descidas</Txt>
            <CountUp to={user.stats.descents} variant="title2" delay={200} />
          </View>
          <View style={[styles.stat, styles.statLine]}>
            <Txt variant="caption" tone="text2">Desnível</Txt>
            <View style={styles.base}>
              <CountUp to={user.stats.dropKm} decimals={1} variant="title2" delay={260} />
              <Txt variant="footnote" tone="text2">km</Txt>
            </View>
          </View>
          <View style={[styles.stat, styles.statLine]}>
            <Txt variant="caption" tone="text2">Vel. máx.</Txt>
            <View style={styles.base}>
              <CountUp to={user.stats.maxSpeed} decimals={1} variant="title2" delay={320} />
              <Txt variant="footnote" tone="text2">km/h</Txt>
            </View>
          </View>
        </Animated.View>

        {/* Garagem: a bicicleta em destaque, toca para abrir o setup. */}
        <Animated.View entering={enter(2)} style={{ gap: space.sm }}>
          <SectionHeader title="Garagem" />
          <Tap ref={garage.ref} onPress={() => garage.open({ name: "setup" })} style={[cardStyle.card, elevation.mid, { padding: 0 }]} scaleTo={0.98} accessibilityLabel={`${bike.name}, abrir setup`}>
            <BikeStage width={inner} height={230} />
            <View style={styles.garageInfo}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="caption" tone="accent">BICICLETA ATIVA</Txt>
                <Txt variant="title3">{bike.name}</Txt>
                <Txt variant="footnote" tone="text2">{bike.kind} · {bike.travel}</Txt>
              </View>
              <View style={styles.setupLink}>
                <Icon name="wrench" size={15} tint={color.text} strokeWidth={2} />
                <Txt variant="footnote" style={{ fontWeight: "600" }}>Setup</Txt>
              </View>
            </View>
            <View style={styles.setupChips}>
              <Badge label={`Frente ${bike.setup.frontPsi} psi`} />
              <Badge label={`Trás ${bike.setup.rearPsi} psi`} />
              <Badge label={`SAG ${bike.setup.shockSag}%`} />
              <Badge label={`Rebound ${bike.setup.forkRebound}`} />
            </View>
          </Tap>
        </Animated.View>

        <Animated.View entering={enter(3)} style={{ gap: space.sm }}>
          <SectionHeader title="Recordes pessoais" />
          <View style={[cardStyle.card, { paddingVertical: 4 }]}>
            {records.map((t, i) => (
              <Tap key={t.id} onPress={() => push({ name: "track", id: t.id })} style={[styles.record, i > 0 && styles.rowLine]} scaleTo={0.99}>
                <Icon name="trophy" size={18} tint={i === 0 ? color.warning : color.text2} />
                <View style={{ flex: 1 }}>
                  <Txt variant="headline">{t.name}</Txt>
                  <Txt variant="caption" tone="text2">{i === 0 ? "Hoje" : i === 1 ? "Ontem" : "26 nov."}</Txt>
                </View>
                <Txt variant="headline" tabular>{clock((t.record?.time ?? 0) + 9.8 + i * 3.1, true)}</Txt>
              </Tap>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={enter(4)} style={{ gap: space.sm }}>
          <SectionHeader title="Amigos" action="Ver todos" />
          <View style={[cardStyle.card, styles.friends]}>
            <View style={styles.faces}>
              {user.friends.map((f, i) => (
                <View key={i} style={[styles.face, { marginLeft: i ? -10 : 0, zIndex: 10 - i }]}>
                  <Txt variant="footnote" style={{ fontWeight: "700" }}>{f}</Txt>
                </View>
              ))}
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="headline">{user.friends.length} amigos</Txt>
              <Txt variant="footnote" tone="text2">És 3.º na Linha do Vale entre amigos</Txt>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={enter(5)} style={{ gap: space.sm }}>
          <SectionHeader title="Partilhados" />
          <View style={styles.shared}>
            {[0, 1, 2].map((i) => (
              <Tap key={i} style={[styles.sharedTile, { width: (inner - 16) / 3 }]} scaleTo={0.95}>
                <Image source={require("../../assets/home-hero.jpg")} style={[styles.sharedImg, { left: -i * 50 - 30 }]} resizeMode="cover" />
                <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.7)"]} style={StyleSheet.absoluteFill} />
                <View style={styles.sharedMeta}>
                  <Icon name="play" size={10} tint={color.text} />
                  <Txt variant="caption" tabular>0:{String(18 + i * 7)}</Txt>
                </View>
              </Tap>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={enter(6)} style={[cardStyle.card, { paddingVertical: 4 }]}>
          <Row icon="gps" label="Gravação e GPS" />
          <Row icon="info" label="Privacidade" value="Ocultar 200 m" />
          <Row icon="distance" label="Unidades" value="km" last />
        </Animated.View>

        <DemoTag label="Dados de demonstração" />
        <Txt variant="caption" tone="text3">
          {num(user.stats.dropKm)} km de desnível e restantes números são exemplos.
        </Txt>
      </View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: layout.gutter, gap: space.xl, paddingTop: space.md },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  stats: { flexDirection: "row", paddingVertical: space.md },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statLine: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: color.hairline },
  base: { flexDirection: "row", alignItems: "baseline", gap: 3 },
  garageInfo: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.md, paddingTop: 2, gap: 12 },
  setupLink: { flexDirection: "row", alignItems: "center", gap: 6, height: 34, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: color.surface2 },
  setupChips: { flexDirection: "row", flexWrap: "wrap", gap: 6, padding: space.md, paddingTop: space.sm },
  record: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: space.md, paddingVertical: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: space.md, paddingVertical: 12 },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  rowIcon: { width: 30, height: 30, borderRadius: 9, backgroundColor: color.surface2, alignItems: "center", justifyContent: "center" },
  friends: { flexDirection: "row", alignItems: "center", gap: 14, padding: space.md },
  faces: { flexDirection: "row" },
  face: { width: 34, height: 34, borderRadius: 17, backgroundColor: color.surface3, borderWidth: 2, borderColor: color.surface, alignItems: "center", justifyContent: "center" },
  shared: { flexDirection: "row", gap: 8 },
  sharedTile: { height: 150, borderRadius: radius.md, overflow: "hidden", backgroundColor: color.surface },
  sharedImg: { position: "absolute", top: 0, height: 150, width: 260 },
  sharedMeta: { position: "absolute", left: 8, bottom: 8, flexDirection: "row", alignItems: "center", gap: 4 },
});
