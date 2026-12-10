import type { ReactNode } from "react";
import { AchievementScreen } from "../screens/Achievement";
import { AddBikeScreen } from "../screens/AddBike";
import { GarageScreen } from "../screens/Garage";
import { AssistantScreen } from "../screens/Assistant";
import { NotificationsScreen } from "../screens/Notifications";
import { WeatherScreen } from "../screens/Weather";
import { RideScreen } from "../screens/Ride";
import { SetupScreen } from "../screens/Setup";
import { TrackScreen } from "../screens/Track";
import type { Route, ScreenName } from "./nav";

/** Que ecrã desenhar para cada rota da pilha. */
export const routes: Partial<Record<ScreenName, (r: Route) => ReactNode>> = {
  ride: (r) => <RideScreen id={r.id ?? "r1"} />,
  track: (r) => <TrackScreen id={r.id ?? "linha-do-vale"} />,
  setup: () => <SetupScreen />,
  garage: () => <GarageScreen />,
  addBike: () => <AddBikeScreen />,
  achievement: () => <AchievementScreen />,
  weather: () => <WeatherScreen />,
  notifications: () => <NotificationsScreen />,
  assistant: () => <AssistantScreen />,
};
