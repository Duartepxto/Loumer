import "./src/polyfills";
import { registerRootComponent } from "expo";
import App from "./App";
import DesignApp from "./DesignApp";

registerRootComponent(
  process.env.EXPO_PUBLIC_RECORDING_BUILD === "1" ? App : DesignApp,
);
