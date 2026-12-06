export type RiderLocationBody = {
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
};

type Coords = {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  speed?: number | null;
  heading?: number | null;
};

/** Drops motion the server rejects. Accuracy is metres, speed is metres per second, heading is degrees. */
export function riderLocationBody(coords: Coords): RiderLocationBody | null {
  const { latitude, longitude } = coords;
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) return null;
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) return null;
  const body: RiderLocationBody = { latitude, longitude };
  if (inRange(coords.accuracy, 0, 1000)) body.accuracy = coords.accuracy;
  if (inRange(coords.speed, 0, 60)) body.speed = coords.speed;
  if (inRange(coords.heading, 0, 360)) body.heading = coords.heading;
  return body;
}

function inRange(value: number | null | undefined, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}
