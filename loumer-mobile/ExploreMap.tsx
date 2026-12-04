import { WebView } from "react-native-webview";
import { exploreMapUrl } from "./exploreMapUrl";

export default function ExploreMap({ index }: { index: number }) {
  return (
    <WebView
      accessibilityLabel="Mapa da região da Lousã"
      source={{ uri: exploreMapUrl(index) }}
      applicationNameForUserAgent="Loumer/0.1"
      nestedScrollEnabled
      style={{ backgroundColor: "#e5e2d8" }}
    />
  );
}
