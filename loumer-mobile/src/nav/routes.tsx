import { CreateTrackScreen } from "../screens/CreateTrack";
import type { ReactNode } from "react";
import { AchievementScreen } from "../screens/Achievement";
import { AddBikeScreen } from "../screens/AddBike";
import { GarageScreen } from "../screens/Garage";
import { AssistantScreen } from "../screens/Assistant";
import { NotificationsScreen } from "../screens/Notifications";
import { WeatherScreen } from "../screens/Weather";
import { PaymentPendingScreen, PaymentScreen } from "../screens/Payment";
import { PlansScreen, ProScreen } from "../screens/Pro";
import { PaymentsScreen, SubscriptionScreen } from "../screens/Subscription";
import { OfflineMapsScreen, SettingsScreen } from "../screens/Settings";
import { EditProfileScreen, FriendsScreen, RiderScreen } from "../screens/People";
import { ReportScreen, ShareScreen } from "../screens/Social";
import { ActivityEmptyScreen } from "../screens/Activity";
import { EmailLoginScreen, EntryScreen, GpsPermissionScreen, NoGpsScreen, NoNetworkScreen } from "../screens/Onboarding";
import { RideScreen } from "../screens/Ride";
import { MyRideScreen } from "../screens/MyRide";
import { EditRideScreen } from "../screens/SaveRide";
import { SetupScreen } from "../screens/Setup";
import { TrackScreen } from "../screens/Track";
import type { Route, ScreenName } from "./nav";

/** Que ecrã desenhar para cada rota da pilha. */
export const routes: Partial<Record<ScreenName, (r: Route) => ReactNode>> = {
  ride: (r) => <RideScreen id={r.id ?? "r1"} />,
  myRide: (r) => <MyRideScreen id={Number(r.id)} />,
  editRide: (r) => <EditRideScreen id={Number(r.id)} />,
  createTrack: (r) => <CreateTrackScreen rideId={Number(r.id)} />,
  track: (r) => <TrackScreen id={r.id ?? "linha-do-vale"} />,
  setup: (r) => <SetupScreen id={r.id} />,
  garage: (r) => <GarageScreen id={r.id} />,
  addBike: () => <AddBikeScreen />,
  achievement: () => <AchievementScreen />,
  weather: () => <WeatherScreen />,
  notifications: () => <NotificationsScreen />,
  assistant: () => <AssistantScreen />,
  pro: () => <ProScreen />,
  plans: () => <PlansScreen />,
  payment: (r) => <PaymentScreen plan={r.id} />,
  paymentPending: () => <PaymentPendingScreen />,
  subscription: () => <SubscriptionScreen />,
  payments: () => <PaymentsScreen />,
  settings: () => <SettingsScreen />,
  offlineMaps: () => <OfflineMapsScreen />,
  editProfile: () => <EditProfileScreen />,
  friends: () => <FriendsScreen />,
  rider: (r) => <RiderScreen id={r.id} />,
  report: (r) => <ReportScreen id={r.id} />,
  share: (r) => <ShareScreen id={r.id} />,
  activityEmpty: () => <ActivityEmptyScreen />,
  // O motor 3D (three) é pesado: só carrega se este ecrã abrir, não no arranque da app.
  bikeBuilder: () => {
    const { BikeBuilderScreen } = require("../screens/BikeBuilder") as typeof import("../screens/BikeBuilder");
    return <BikeBuilderScreen />;
  },
  entry: () => <EntryScreen />,
  emailLogin: () => <EmailLoginScreen />,
  gpsPermission: () => <GpsPermissionScreen />,
  noGps: () => <NoGpsScreen />,
  noNetwork: () => <NoNetworkScreen />,
};
