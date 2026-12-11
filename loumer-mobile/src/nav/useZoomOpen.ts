import { useCallback, useRef } from "react";
import { useNav, type Route, type ViewNode } from "./nav";

/**
 * Liga um elemento tocável a um ecrã de detalhe que nasce dele.
 * Põe `ref` no elemento e chama `open(rota)` no toque: medimos onde o elemento está
 * em relação à raiz da app e o detalhe cresce a partir desse retângulo.
 * Se a medição falhar, o detalhe entra da direita como antes.
 */
export function useZoomOpen() {
  const ref = useRef<ViewNode | null>(null);
  const { push, rootRef } = useNav();
  const open = useCallback(
    (route: Route) => {
      const node = ref.current;
      const root = rootRef.current;
      if (!node || !root) return push(route);
      node.measureLayout(
        root,
        (x, y, w, h) => push(route, w > 0 && h > 0 ? { x, y, w, h } : undefined),
        () => push(route),
      );
    },
    [push, rootRef],
  );
  return { ref, open };
}
