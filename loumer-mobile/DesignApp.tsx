import { useCallback, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavProvider } from "./src/nav/nav";
import { Shell } from "./src/nav/Shell";
import { RecordingProvider } from "./src/state/recording";
import { color } from "./src/theme/tokens";
import { Splash } from "./src/ui/Splash";

/**
 * Protótipo navegável do design do Loumer, com dados de demonstração.
 * A gravação GPS real continua em App.tsx (EXPO_PUBLIC_RECORDING_BUILD=1).
 */
export default function DesignApp() {
  const [splash, setSplash] = useState(true);
  const hideSplash = useCallback(() => setSplash(false), []);
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <NavProvider>
          <RecordingProvider>
            <View style={[styles.root, Platform.OS === "web" && styles.web]}>
              <Shell />
              {splash && <Splash onDone={hideSplash} />}
            </View>
          </RecordingProvider>
        </NavProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  web: { width: "100%", maxWidth: 440, alignSelf: "center", overflow: "hidden" },
});
