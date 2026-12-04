import { createElement } from "react";
import { exploreMapUrl } from "./exploreMapUrl";

export default function ExploreMap({ index }: { index: number }) {
  return createElement("iframe", {
    title: "Mapa da região da Lousã",
    src: exploreMapUrl(index),
    style: {
      display: "block",
      width: "100%",
      height: "100%",
      border: 0,
      background: "#e5e2d8",
    },
  });
}
