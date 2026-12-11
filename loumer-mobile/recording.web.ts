import type { Point, Ride } from './recording';
import { validateTrack, type Track } from './track';

// Browser preview data. Android and iOS resolve recording.ts instead.
const sample: [number, number][] = [
  [41.622, -8.231], [41.621, -8.232], [41.6204, -8.231], [41.6198, -8.232],
  [41.6196, -8.2334], [41.6189, -8.233], [41.6186, -8.2318], [41.618, -8.2314],
  [41.6177, -8.2321], [41.6171, -8.2333], [41.616, -8.2336], [41.6156, -8.2345],
];
const exampleStart = new Date(2026, 11, 3, 15, 42).getTime();
const rides: Ride[] = [{ id: 1, started: exampleStart, ended: exampleStart + 130_000, status: 'saved' }];
const tracks = new Map<number, Track>([[1, { rideId: 1, name: 'Descida de exemplo', markers: [exampleStart + 10_000, exampleStart + 60_000, exampleStart + 100_000] }]]);
let nextId = 2;

export const getActive = () => rides.find(ride => ride.status === 'recording') ?? null;
export const getRides = () => rides.map(ride => ({ ...ride }));
export const getError = (_id: number) => null;
export const serviceRunning = async () => !!getActive();
export const getTrack = (id: number) => tracks.get(id) ?? null;

export function getPoints(id: number): Point[] {
  const ride = rides.find(item => item.id === id);
  if (!ride) return [];
  const count = ride.id === 1 ? sample.length : Math.min(sample.length, Math.max(0, Math.floor(((ride.ended ?? Date.now()) - ride.started) / 400)));
  return sample.slice(0, count).map(([latitude, longitude], index) => ({
    latitude, longitude, timestamp: ride.started + index * (ride.id === 1 ? 10_000 : 400),
    altitude: null, speed: null, accuracy: null,
  }));
}

export function saveTrack(track: Track) {
  validateTrack(track, getPoints(track.rideId));
  tracks.set(track.rideId, { ...track, name: track.name.trim(), markers: [...track.markers] });
}

export async function startRide() {
  if (getActive()) return;
  rides.unshift({ id: nextId++, started: Date.now(), ended: null, status: 'recording' });
}

export async function stopRide() {
  const ride = getActive();
  if (!ride) return;
  ride.ended = Date.now();
  ride.status = getPoints(ride.id).length ? 'saved' : 'empty';
}
