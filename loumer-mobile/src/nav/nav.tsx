import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

export type TabName = "home" | "explore" | "record" | "activity" | "profile";

export type Route =
  | { name: "ride"; id: string }
  | { name: "track"; id: string }
  | { name: "setup" };

export type StackEntry = { key: number; route: Route; closing: boolean };

type Nav = {
  tab: TabName;
  setTab: (tab: TabName) => void;
  stack: StackEntry[];
  push: (route: Route) => void;
  /** Pede ao ecrã do topo para sair com animação. */
  pop: () => void;
  /** Remove de vez, chamado no fim da animação de saída. */
  remove: (key: number) => void;
  popToRoot: () => void;
  /** Pistas pedidas a partir de outros ecrãs (ex.: Início → Explorar com uma pista). */
  focusTrack: string | null;
  setFocusTrack: (id: string | null) => void;
};

const NavContext = createContext<Nav | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<TabName>("home");
  const [stack, setStack] = useState<StackEntry[]>([]);
  const [focusTrack, setFocusTrack] = useState<string | null>(null);
  const seq = useRef(1);

  const push = useCallback((route: Route) => {
    setStack((s) => [...s, { key: seq.current++, route, closing: false }]);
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
    () => ({ tab, setTab, stack, push, pop, remove, popToRoot, focusTrack, setFocusTrack }),
    [tab, setTab, stack, push, pop, remove, popToRoot, focusTrack],
  );
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav() {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("useNav fora do NavProvider");
  return ctx;
}
