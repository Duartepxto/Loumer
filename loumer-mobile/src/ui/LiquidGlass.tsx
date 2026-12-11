import { type ReactNode } from "react";
import { Platform, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

/**
 * "Liquid glass": uma superfície de vidro escuro.
 * - O que está por trás fica desfocado e um pouco mais saturado (na web, com backdrop-filter).
 * - Um brilho suave no topo e uma aresta clara fina, como luz a bater no vidro.
 * - Por baixo, uma sombra ligeira para o vidro "flutuar".
 *
 * No telemóvel o desfoque real precisa de um pacote (expo-blur ou, no iOS 26, o vidro do sistema).
 * Sem ele, o vidro fica mais opaco para o texto continuar legível.
 */
export function LiquidGlass({
  children,
  radius,
  style,
  tint = "rgba(22,29,24,0.52)",
  strength = 1,
  onLayout,
  blur = true,
}: {
  children?: ReactNode;
  radius: number;
  style?: StyleProp<ViewStyle>;
  /** Cor do vidro por cima do desfoque. */
  tint?: string;
  /** 0–1: quanto brilho na aresta e no topo. */
  strength?: number;
  onLayout?: (e: LayoutChangeEvent) => void;
  /** Desfocar o que está por trás. Desliga-se em vidro dentro de vidro. */
  blur?: boolean;
}) {
  const web = Platform.OS === "web" && blur;
  return (
    <View
      onLayout={onLayout}
      style={[
        {
          borderRadius: radius,
          overflow: "hidden",
          backgroundColor: web || !blur ? tint : "rgba(22,29,24,0.94)",
          shadowColor: "#000",
          shadowOpacity: 0.35,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 8,
        },
        web && ({ backdropFilter: "blur(22px) saturate(170%)", WebkitBackdropFilter: "blur(22px) saturate(170%)" } as object),
        style,
      ]}
    >
      {/* Brilho do topo: a luz cai de cima e esbate até meio. */}
      <LinearGradient
        pointerEvents="none"
        colors={[`rgba(238,240,232,${0.14 * strength})`, "rgba(238,240,232,0.02)", "rgba(238,240,232,0)"]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Reflexo fino na aresta de cima. */}
      <LinearGradient
        pointerEvents="none"
        colors={["rgba(255,255,255,0)", `rgba(255,255,255,${0.35 * strength})`, "rgba(255,255,255,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ position: "absolute", left: radius * 0.6, right: radius * 0.6, top: 0, height: 1 }}
      />
      {children}
      {/* Aresta clara por cima de tudo, sem ocupar espaço (assim o conteúdo fica centrado). */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1, borderColor: `rgba(238,240,232,${0.16 * strength})` }]} />
    </View>
  );
}

/**
 * O mesmo vidro em forma de estilo, para peças que já existem (pesquisa, cartões, folhas).
 * Na web desfoca o que está por trás; no telemóvel, sem pacote de desfoque, fica quase opaco.
 */
export function glassStyle(alpha = 0.55): ViewStyle {
  const web = Platform.OS === "web";
  return {
    backgroundColor: web ? `rgba(22,29,24,${alpha})` : "rgba(22,29,24,0.96)",
    borderWidth: 1,
    borderColor: "rgba(238,240,232,0.12)",
    ...(web ? ({ backdropFilter: "blur(22px) saturate(170%)", WebkitBackdropFilter: "blur(22px) saturate(170%)" } as object) : {}),
  };
}
