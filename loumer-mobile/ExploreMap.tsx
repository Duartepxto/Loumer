import { WebView } from "react-native-webview";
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
  return (
    <WebView
      accessibilityLabel="Mapa da região da Lousã"
      source={{ html: exploreMapHtml({ index, visible }) }}
      applicationNameForUserAgent="Loumer/0.1"
      nestedScrollEnabled
      onMessage={({ nativeEvent }) => {
        const selected = mapSelection(nativeEvent.data);
        if (selected !== null) onSelect(selected);
      }}
      style={{ backgroundColor: "#172021" }}
    />
  );
}
