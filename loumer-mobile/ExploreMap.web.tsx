import { useEffect, useRef } from "react";
import {
  exploreMapHtml,
  mapSelection,
  type ExploreMapProps,
} from "./exploreMapDesign";

export default function ExploreMap({
  index,
  visible,
  onSelect,
}: ExploreMapProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const handle = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const selected = mapSelection(event.data);
      if (selected !== null) onSelect(selected);
    };
    window.addEventListener("message", handle);
    return () => window.removeEventListener("message", handle);
  }, [onSelect]);
  return (
    <iframe
      ref={frame}
      title="Mapa da região da Lousã"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      srcDoc={exploreMapHtml({ index, visible })}
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        border: 0,
        background: "#172021",
      }}
    />
  );
}
