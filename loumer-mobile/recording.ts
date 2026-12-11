import * as SQLite from "expo-sqlite";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { validateTrack, type Track } from "./track";

const TASK = "loumer-location";
export type Ride = {
  id: number;
  started: number;
  ended: number | null;
  status: string;
};
export type Point = {
  latitude: number;
  longitude: number;
  timestamp: number;
  accuracy: number | null;
  altitude: number | null;
  speed: number | null;
};
export const db = SQLite.openDatabaseSync("loumer.db");
db.execSync(`PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS rides (id INTEGER PRIMARY KEY AUTOINCREMENT, started INTEGER NOT NULL, ended INTEGER, status TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS points (id INTEGER PRIMARY KEY AUTOINCREMENT, ride_id INTEGER NOT NULL, timestamp INTEGER NOT NULL, latitude REAL NOT NULL, longitude REAL NOT NULL, accuracy REAL, altitude REAL, speed REAL, UNIQUE(ride_id, timestamp));
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, ride_id INTEGER, timestamp INTEGER NOT NULL, message TEXT NOT NULL);`);
db.execSync(
  "CREATE TABLE IF NOT EXISTS tracks (rideId INTEGER PRIMARY KEY, name TEXT NOT NULL, markers TEXT NOT NULL)",
);

export function getTrack(rideId: number): Track | null {
  const record = db.getFirstSync<{
    rideId: number;
    name: string;
    markers: string;
  }>("SELECT * FROM tracks WHERE rideId=?", rideId);
  return record ? { ...record, markers: JSON.parse(record.markers) } : null;
}

export function saveTrack(track: Track) {
  const ride = db.getFirstSync<Ride>(
    "SELECT * FROM rides WHERE id=?",
    track.rideId,
  );
  if (ride?.status !== "saved")
    throw new Error("Termina e guarda a gravação antes de criar a pista.");
  validateTrack(track, getPoints(track.rideId));
  db.runSync(
    `INSERT INTO tracks (rideId,name,markers) VALUES (?,?,?)
    ON CONFLICT(rideId) DO UPDATE SET name=excluded.name, markers=excluded.markers`,
    track.rideId,
    track.name.trim(),
    JSON.stringify(track.markers),
  );
}

TaskManager.defineTask(TASK, async ({ data, error }) => {
  const ride = getActive();
  if (!ride) return;
  if (error) {
    db.runSync(
      "INSERT INTO events (ride_id,timestamp,message) VALUES (?,?,?)",
      ride.id,
      Date.now(),
      "Erro GPS: " + error.message,
    );
    return;
  }
  const locations =
    (data as { locations?: Location.LocationObject[] } | undefined)
      ?.locations ?? [];
  db.withTransactionSync(() => {
    for (const l of locations) {
      const c = l.coords;
      if (
        !Number.isFinite(c.latitude) ||
        !Number.isFinite(c.longitude) ||
        !Number.isFinite(l.timestamp) ||
        l.timestamp < ride.started
      )
        continue;
      db.runSync(
        "INSERT OR IGNORE INTO points (ride_id,timestamp,latitude,longitude,accuracy,altitude,speed) VALUES (?,?,?,?,?,?,?)",
        ride.id,
        l.timestamp,
        c.latitude,
        c.longitude,
        c.accuracy,
        c.altitude,
        c.speed,
      );
    }
  });
});
export function getActive() {
  return db.getFirstSync<Ride>(
    "SELECT * FROM rides WHERE status = 'recording' ORDER BY id DESC LIMIT 1",
  );
}
export function getRides() {
  return db.getAllSync<Ride>("SELECT * FROM rides ORDER BY started DESC");
}
export function getPoints(id: number) {
  return db.getAllSync<Point>(
    "SELECT latitude,longitude,timestamp,accuracy,altitude,speed FROM points WHERE ride_id=? ORDER BY timestamp",
    id,
  );
}
export function getError(id: number) {
  return (
    db.getFirstSync<{ message: string }>(
      "SELECT message FROM events WHERE ride_id=? ORDER BY id DESC LIMIT 1",
      id,
    )?.message ?? null
  );
}
export async function serviceRunning() {
  return Location.hasStartedLocationUpdatesAsync(TASK);
}
export async function startRide() {
  if (getActive()) throw new Error("Já existe uma gravação em curso.");
  if (!(await Location.hasServicesEnabledAsync()))
    throw new Error("Ativa a localização do telemóvel.");
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (!foreground.granted || foreground.android?.accuracy === "coarse")
    throw new Error("É necessária permissão de localização precisa.");
  const background = await Location.requestBackgroundPermissionsAsync();
  if (!background.granted)
    throw new Error(
      "Autoriza a localização em segundo plano para gravar com o ecrã bloqueado.",
    );
  if (getActive()) throw new Error("Já existe uma gravação em curso.");
  const result = db.runSync(
    "INSERT INTO rides (started,status) VALUES (?, 'recording')",
    Date.now(),
  );
  try {
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 1000,
      distanceInterval: 1,
      pausesUpdatesAutomatically: false,
      foregroundService: {
        notificationTitle: "Loumer está a gravar",
        notificationBody: "A tua descida está a ser registada.",
        killServiceOnDestroy: false,
      },
    });
  } catch (e) {
    db.runSync(
      "UPDATE rides SET status='failed', ended=? WHERE id=?",
      Date.now(),
      result.lastInsertRowId,
    );
    throw e;
  }
}
export async function stopRide() {
  const ride = getActive();
  if (!ride) return;
  if (await serviceRunning()) await Location.stopLocationUpdatesAsync(TASK);
  db.runSync(
    `UPDATE rides SET ended=?, status=CASE
    WHEN EXISTS (SELECT 1 FROM points WHERE ride_id=rides.id) THEN 'saved'
    ELSE 'empty' END WHERE id=?`,
    Date.now(),
    ride.id,
  );
}
