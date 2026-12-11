import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { ComponentRef } from "react";
import type { View } from "react-native";

/** Instância de uma View (o objeto a que um ref aponta). */
export type ViewNode = ComponentRef<typeof View>;

export type TabName = "home" | "explore" | "record" | "activity" | "profile";

/** Ecrãs que abrem por cima dos separadores. */
export type ScreenName =
  | "activityEmpty"
  | "bikeBuilder"
  | "ride"
  | "myRide"
  | "track"
  | "setup"
  | "share"
  | "report"
  | "pro"
  | "plans"
  | "payment"
  | "paymentPending"
  | "subscription"
  | "payments"
  | "settings"
  | "offlineMaps"
  | "editProfile"
  | "rider"
  | "friends"
  | "garage"
  | "editRide"
  | "createTrack"
  | "addBike"
  | "achievement"
  | "weather"
  | "notifications"
  | "assistant"
  | "entry"
  | "emailLogin"
  | "gpsPermission"
  | "noGps"
  | "noNetwork";

/** `id` diz qual pista, descida ou rider; `modal` faz o ecrã subir de baixo em vez de vir da direita. */
export type Route = { name: ScreenName; id?: string; modal?: boolean };

/** Retângulo no ecrã, relativo à raiz da app. */
export type Rect = { x: number; y: number; w: number; h: number };

/**
 * Entrada da pilha. `origin` é o sítio de onde o detalhe nasceu (um cartão ou uma linha):
 * quando existe, o ecrã abre-se a partir dali e volta para lá ao fechar.
 */
export type StackEntry = { key: number; route: Route; closing: boolean; origin?: Rect };

type Nav = {
  tab: TabName;
  setTab: (tab: TabName) => void;
  stack: StackEntry[];
  push: (route: Route, origin?: Rect) => void;
  /** Pede ao ecrã do topo para sair com animação. */
  pop: () => void;
  /** Remove de vez, chamado no fim da animação de saída. */
  remove: (key: number) => void;
  popToRoot: () => void;
  /** Pistas pedidas a partir de outros ecrãs (ex.: Início → Explorar com uma pista). */
  focusTrack: string | null;
  setFocusTrack: (id: string | null) => void;
  /** Raiz da app, para medir de onde parte cada transição. */
  rootRef: RefObject<ViewNode | null>;
  /** Quantos ecrãs pediram para esconder a barra de baixo (a gravar, guardado...). */
  barHidden: number;
  setBarHidden: (fn: (n: number) => number) => void;
};

const NavContext = createContext<Nav | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<TabName>("home");
  const [stack, setStack] = useState<StackEntry[]>([]);
  const [focusTrack, setFocusTrack] = useState<string | null>(null);
  const [barHidden, setBarHidden] = useState(0);
  const seq = useRef(1);
  const rootRef = useRef<ViewNode | null>(null);

  const push = useCallback((route: Route, origin?: Rect) => {
    setStack((s) => [...s, { key: seq.current++, route, closing: false, origin }]);
  }, []);
  const pop = useCallback(() => {
    setStack((s) => {
      const top = [...s].reverse().find((e) => !e.closing);
      return top ? s.map((e) => (e.key === top.key ? { ...e, closing: true } : e)) : s;
    });
  }, []);
  const remove = useCallback((key: number) => setStack((s) => s.filter((e) => e.key !== key)), []);
  const popToRoot = useCallback(() => setStack((s) => s.map((e) => ({ ...e, closing: true }))), []);
  const setTab = useCallback(
    (next: TabName) => {
      setStack((s) => (s.length ? s.map((e) => ({ ...e, closing: true })) : s));
      setTabState(next);
    },
    [],
  );

  const value = useMemo(
    () => ({ tab, setTab, stack, push, pop, remove, popToRoot, focusTrack, setFocusTrack, rootRef, barHidden, setBarHidden }),
    [tab, setTab, stack, push, pop, remove, popToRoot, focusTrack, barHidden],
  );
  // Só em desenvolvimento: deixa abrir qualquer ecrã a partir da consola do browser, para testar.
  if (__DEV__) (globalThis as { __loumerNav?: unknown }).__loumerNav = value;
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav() {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("useNav fora do NavProvider");
  return ctx;
}

/** Esconde a barra de baixo enquanto `hide` for verdadeiro e o ecrã estiver montado. */
export function useHideTabBar(hide: boolean) {
  const { setBarHidden } = useNav();
  useEffect(() => {
    if (!hide) return;
    setBarHidden((n) => n + 1);
    return () => setBarHidden((n) => n - 1);
  }, [hide, setBarHidden]);
}
