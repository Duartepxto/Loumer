import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";
import { rides, type Ride } from "../data/demo";
import { stagger } from "../theme/motion";
import { color, layout, space } from "../theme/tokens";
import { RideRow } from "../ui/Cards";
import { Chip, DemoTag } from "../ui/Controls";
import { TabScreen } from "../ui/Screen";
import { Txt } from "../ui/Txt";

type Filter = "todas" | "descidas" | "passeios" | "recordes";

const filters: { value: Filter; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "descidas", label: "Descidas" },
  { value: "passeios", label: "Passeios" },
  { value: "recordes", label: "Recordes" },
];

const match = (r: Ride, f: Filter) =>
  f === "todas" || (f === "descidas" && r.kind === "descida") || (f === "passeios" && r.kind === "passeio") || (f === "recordes" && r.pr);

export function ActivityScreen() {
  const [filter, setFilter] = useState<Filter>("todas");
  const groups = useMemo(() => {
    const list = rides.filter((r) => match(r, filter));
    const out: { title: string; items: Ride[] }[] = [];
    for (const r of list) {
      const g = out.find((x) => x.title === r.group);
      if (g) g.items.push(r);
      else out.push({ title: r.group, items: [r] });
    }
    return out;
  }, [filter]);

  let n = 0;
  return (
    <TabScreen title="Atividade" right={<DemoTag />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {filters.map((f) => (
          <Chip key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} icon={f.value === "recordes" ? "trophy" : undefined} />
        ))}
      </ScrollView>
      <View style={styles.list}>
        {groups.map((g) => (
          <Animated.View key={`${filter}-${g.title}`} layout={LinearTransition.springify().damping(20)}>
            <Animated.View entering={FadeInDown.delay(n * stagger).duration(320)} style={{ marginBottom: 2 }}>
              <Txt variant="overline" tone="text2">
                {g.title.toUpperCase()}
              </Txt>
            </Animated.View>
            {g.items.map((r, i) => (
              <Animated.View key={r.id} entering={FadeInDown.delay(++n * stagger).duration(340)}>
                <RideRow ride={r} last={i === g.items.length - 1} />
              </Animated.View>
            ))}
          </Animated.View>
        ))}
        {!groups.length && (
          <View style={styles.empty}>
            <Txt variant="headline">Nada por aqui ainda</Txt>
            <Txt variant="footnote" tone="text2">As descidas que gravares aparecem nesta lista.</Txt>
          </View>
        )}
      </View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  filters: { gap: 8, paddingHorizontal: layout.gutter, paddingVertical: space.md },
  list: { paddingHorizontal: layout.gutter, gap: space.xxl },
  empty: { alignItems: "center", gap: 6, paddingVertical: 60, backgroundColor: color.surface, borderRadius: 24 },
});
