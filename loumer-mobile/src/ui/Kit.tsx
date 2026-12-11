import { useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useNav } from "../nav/nav";
import { rise } from "../theme/motion";
import { color, layout } from "../theme/tokens";
import { useTopInset } from "./Screen";
import { Tap } from "./Tap";
import { LiquidGlass as Glass } from "./LiquidGlass";
import { Txt } from "./Txt";

/**
 * Peças pequenas do design, para os ecrãs ficarem curtos e iguais entre si.
 * Tamanhos e cores vêm do documento de passagem do design.
 */

type W = TextStyle["fontWeight"];

/** Texto com tamanho, peso e cor diretos. `ls` é o espaçamento em em (ex.: −0.03). */
export function T({
  s = 15,
  w = "400",
  c = color.text,
  lh,
  ls,
  italic,
  center,
  right,
  num,
  upper,
  style,
  children,
  ...rest
}: TextProps & {
  s?: number;
  w?: W;
  c?: string;
  lh?: number;
  ls?: number;
  italic?: boolean;
  center?: boolean;
  right?: boolean;
  num?: boolean;
  upper?: boolean;
  children?: ReactNode;
}) {
  return (
    <Txt
      tabular={num}
      {...rest}
      style={[
        {
          fontSize: s,
          lineHeight: lh ?? Math.round(s * (s >= 28 ? 1.08 : 1.3)),
          fontWeight: w,
          color: c,
          letterSpacing: ls !== undefined ? ls * s : undefined,
          fontStyle: italic ? "italic" : undefined,
          textAlign: center ? "center" : right ? "right" : undefined,
          textTransform: upper ? "uppercase" : undefined,
        },
        style,
      ]}
    >
      {children}
    </Txt>
  );
}

/** Ícones de traço do design (24 × 24). */
export const ic = {
  back: "M15 5 8 12l7 7",
  share: "M12 3v13M7 8l5-5 5 5M5 14v6h14v-6",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3",
  stopwatch: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M10 2h4",
  warn: "M12 3 2 20h20zM12 10v4M12 17h.01",
  cloud: "M7 16a5 5 0 1 1 1-9.9A6 6 0 0 1 19 9a4 4 0 0 1-1 7.9z",
  rain: "M7 14a5 5 0 1 1 1-9.9A6 6 0 0 1 19 7a4 4 0 0 1-1 7.9M8 18l-1 3M12 18l-1 3M16 18l-1 3",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  wind: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8",
  bike: "M5.5 20.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM18.5 20.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5.5 17 9 9h6l3.5 8M9 9 12 17h-2M14 6h3",
  van: "M3 6h14v10H3zM17 9h3l1.5 3v4H17M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  parking: "M7 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM10 16V8h3a2.5 2.5 0 0 1 0 5h-3",
  chevron: "M9 5l7 7-7 7",
  close: "M6 6l12 12M18 6 6 18",
  check: "M5 12.5l4.5 4.5L19 7",
  plus: "M12 5v14M5 12h14",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  bell: "M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  pin: "M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  gps: "M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 1v4M12 19v4M1 12h4M19 12h4",
  wifiOff: "M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2.4-1.7M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 10.7 5M12 20h.01",
  edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14",
  logout: "M15 4h4v16h-4M10 17l5-5-5-5M15 12H3",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01",
  wrench: "M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L4 12l8-8z",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
  camera: "M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  ruler: "M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2",
  diamond: "M12 2 22 12 12 22 2 12zM9 14v-3h5M12 9l2 2-2 2",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  receipt: "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6",
  star: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z",
  offline: "M12 3v12M7 10l5 5 5-5M4 21h16",
  route: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 15V9a4 4 0 0 1 4-4h6M18 9v6a4 4 0 0 1-4 4H8",
  mountain: "M3 20 9 9l4 6 3-4 5 9z",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  globe: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
  moon: "M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z",
  ruler2: "M4 6h16M4 12h10M4 18h16",
  copy: "M8 8h12v12H8zM4 16V4h12",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  apple: "M16 3c0 2-1.5 3.5-3.3 3.5C12.5 4.7 14 3 16 3zM19 17c-1 2.3-2.2 4-3.7 4-1.3 0-1.7-.8-3.3-.8s-2.1.8-3.3.8C6.5 21 4 17 4 13c0-3.2 2-5 4-5 1.4 0 2.4.9 3.6.9 1.1 0 2-.9 3.7-.9 1.2 0 2.7.6 3.6 2-3.2 1.8-2.7 6.2.1 7z",
  google: "M21 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5c-.2 1.2-.9 2.2-1.9 2.8v2.3h3C19.9 17.4 21 15 21 12.2zM12 21c2.5 0 4.6-.8 6.1-2.2l-3-2.3c-.8.6-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H3.8v2.4A9 9 0 0 0 12 21zM6.9 13.6a5.4 5.4 0 0 1 0-3.4V7.8H3.8a9 9 0 0 0 0 8.2zM12 6.5c1.3 0 2.5.5 3.5 1.4l2.6-2.6A9 9 0 0 0 3.8 7.8l3.1 2.4C7.6 8.1 9.6 6.5 12 6.5z",
} as const;
export type IcName = keyof typeof ic;

/** Ícone de traço. */
export function Ico({ n, d, size = 18, c = color.text, sw = 2, fill = "none", vb = "0 0 24 24" }: { n?: IcName; d?: string; size?: number; c?: string; sw?: number; fill?: string; vb?: string }) {
  return (
    <Svg width={size} height={size} viewBox={vb} fill={fill} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d ?? ic[n ?? "chevron"]} />
    </Svg>
  );
}

/** Botão redondo de 44 px (ou outro tamanho), escuro. */
export function Round({ n, onPress, label, size = 44, bg = color.surface, c = color.text, icon, iconSize = 18, style }: { n?: IcName; onPress?: () => void; label: string; size?: number; bg?: string; c?: string; icon?: ReactNode; iconSize?: number; style?: StyleProp<ViewStyle> }) {
  // Por cima de fotos e mapas, os botões redondos são de vidro.
  const glass = bg === color.surface || bg === "transparent" || bg.startsWith("rgba(11,15,12");
  const inner = icon ?? <Ico n={n} size={iconSize} c={c} sw={2.2} />;
  return (
    <Tap onPress={onPress} scaleTo={0.92} accessibilityLabel={label} hitSlop={6} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: glass ? undefined : bg, alignItems: "center", justifyContent: "center" }, style]}>
      {glass ? (
        <Glass radius={size / 2} style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
          {inner}
        </Glass>
      ) : (
        inner
      )}
    </Tap>
  );
}

/** Botão de voltar do design: seta num círculo de 44 px. */
export function Back({ bg = color.surface, onPress }: { bg?: string; onPress?: () => void }) {
  const { pop } = useNav();
  return <Round n="back" label="Voltar" bg={bg} onPress={onPress ?? pop} iconSize={20} />;
}

/** Topo dos ecrãs que sobem de baixo: fechar à esquerda, DEMO à direita, algo no meio. */
/** `demo`: mostra a etiqueta Exemplo (só quando o ecrã mostra dados de demonstração). */
export function ModalTop({ middle, onClose, demo = true }: { middle?: ReactNode; onClose?: () => void; demo?: boolean }) {
  const { pop } = useNav();
  const top = useTopInset();
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 8, right: 16, top: top + 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between", zIndex: 5 }}>
      <Round n="close" label="Fechar" iconSize={16} onPress={onClose ?? pop} />
      {middle}
      {demo ? <Demo /> : <View />}
    </View>
  );
}

/** Etiqueta "DEMO" pequena, para os dados de demonstração estarem sempre identificados. */
export function Demo({ c = color.text2 }: { c?: string }) {
  return (
    <T s={10} w="600" ls={0.06} upper c={c}>
      Exemplo
    </T>
  );
}

/** Etiqueta PRO em itálico amarelo. */
export function ProTag({ s = 11 }: { s?: number }) {
  return (
    <View style={{ backgroundColor: color.accent, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 }}>
      <T s={s} w="800" italic ls={0.02} c={color.onAccent} lh={s + 2}>
        PRO
      </T>
    </View>
  );
}

/** Avatar redondo com iniciais. O teu é amarelo. */
export function Avatar({ ini, size = 36, me, bg, fg }: { ini: string; size?: number; me?: boolean; bg?: string; fg?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? (me ? color.accent : color.surface3), alignItems: "center", justifyContent: "center" }}>
      <T s={Math.round(size * 0.36)} w="800" c={fg ?? (me ? color.onAccent : color.text)}>
        {ini}
      </T>
    </View>
  );
}

/** Título de secção: 20 px, peso 700. */
export function H2({ children, right, style }: { children: ReactNode; right?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }, style]}>
      <T s={20} w="700" ls={-0.02} accessibilityRole="header">
        {children}
      </T>
      {right}
    </View>
  );
}

/** Entrada em cascata do design (sobe 14 px e aparece). */
export function Rise({ i = 0, base = 0, style, children }: { i?: number; base?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <Animated.View entering={rise(i, base)} style={style}>
      {children}
    </Animated.View>
  );
}

/**
 * Linha de lista com linha fina por cima (o design usa listas, não caixas).
 * Ícone opcional à esquerda, título e subtítulo, e o que for preciso à direita.
 */
export function Row({
  icon,
  title,
  sub,
  right,
  onPress,
  first,
  last,
  h = 60,
  chevron,
  titleColor,
  titleW = "400",
  style,
}: {
  icon?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  first?: boolean;
  last?: boolean;
  h?: number;
  chevron?: boolean;
  titleColor?: string;
  titleW?: W;
  style?: StyleProp<ViewStyle>;
}) {
  const body = (
    <>
      {icon}
      <View style={{ flex: 1, gap: 2 }}>
        {typeof title === "string" ? (
          <T s={15} w={titleW} c={titleColor}>
            {title}
          </T>
        ) : (
          title
        )}
        {sub !== undefined && (typeof sub === "string" ? <T s={13} c={color.text2}>{sub}</T> : sub)}
      </View>
      {right}
      {chevron && <Ico n="chevron" size={14} c={color.text2} sw={2} />}
    </>
  );
  const s = [styles.row, { minHeight: h }, !first && styles.lineTop, last && styles.lineBottom, style];
  return onPress ? (
    <Tap onPress={onPress} scaleTo={0.99} feedback="select" style={s}>
      {body}
    </Tap>
  ) : (
    <View style={s}>{body}</View>
  );
}

/**
 * Página que faz scroll, com o botão de voltar no topo e espaço para a barra de baixo.
 * `header` fica fixo por cima (ex.: botões sobre uma imagem).
 */
export function Page({
  children,
  back = true,
  backBg,
  right,
  title,
  tabBar = true,
  footer,
  padTop = true,
  contentStyle,
}: {
  children: ReactNode;
  back?: boolean;
  backBg?: string;
  right?: ReactNode;
  title?: string;
  tabBar?: boolean;
  footer?: ReactNode;
  padTop?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const top = useTopInset();
  // Se a barra de baixo está escondida, não é preciso deixar espaço para ela.
  const { barHidden } = useNav();
  tabBar = tabBar && barHidden === 0;
  const barH = top + 10 + 44;
  // Depois de descer um pouco, uma faixa escura por trás da barra de estado e dos botões,
  // para o texto não passar por baixo deles.
  const [scrolled, setScrolled] = useState(false);
  return (
    <View style={styles.fill}>
      <ScrollView
        scrollEventThrottle={32}
        onScroll={(e) => {
          const s = e.nativeEvent.contentOffset.y > 40;
          if (s !== scrolled) setScrolled(s);
        }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[{ paddingTop: padTop ? barH + 10 : 0, paddingBottom: (tabBar ? layout.bottomInset : 40) + (footer ? 90 : 16) }, contentStyle]}
      >
        {children}
      </ScrollView>
      {scrolled && (
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} pointerEvents="none" style={[styles.scrim, { height: barH + 28 }]}>
          <LinearGradient colors={[color.bg, color.bg, "rgba(11,15,12,0)"]} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
        </Animated.View>
      )}
      {(back || right || title) && (
        <View pointerEvents="box-none" style={[styles.bar, { top: top + 10 }]}>
          {back ? <Back bg={backBg} /> : <View />}
          {title && (
            <T s={17} w="700" style={styles.barTitle} numberOfLines={1}>
              {title}
            </T>
          )}
          <View style={{ flexDirection: "row", gap: 8 }}>{right}</View>
        </View>
      )}
      {footer && <View style={[styles.footer, { bottom: tabBar ? layout.bottomInset - 10 : 34 }]}>{footer}</View>}
    </View>
  );
}

/** Pequeno aviso que aparece e desaparece por cima de tudo. */
export function Toast({ text, top = 110 }: { text: string; top?: number }) {
  return (
    <Animated.View
      entering={rise(0)}
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={{ position: "absolute", top, alignSelf: "center", height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: color.text, flexDirection: "row", alignItems: "center", gap: 8, zIndex: 30 }}
    >
      <T s={14} w="700" c={color.bg}>
        {text}
      </T>
    </Animated.View>
  );
}

/** Imagem a encher o pai. Na web, `absoluteFill` sozinho deixa a imagem no tamanho original. */
export const fillImg = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" } as const;

export const styles = StyleSheet.create({
  scrim: { position: "absolute", left: 0, right: 0, top: 0, zIndex: 4 },
  fill: { flex: 1, backgroundColor: color.bg },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  lineTop: { borderTopWidth: 1, borderTopColor: color.hairline },
  lineBottom: { borderBottomWidth: 1, borderBottomColor: color.hairline },
  bar: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  barTitle: { position: "absolute", left: 56, right: 56, textAlign: "center" },
  footer: { position: "absolute", left: 16, right: 16 },
  pad: { paddingHorizontal: 16 },
});
