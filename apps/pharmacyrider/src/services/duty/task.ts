import * as TaskManager from 'expo-task-manager';

import { configuredApiBaseUrl } from '../../config/env';
import { isRecord } from '../../utils/record';
import { ApiError } from '../api/problem';
import { createLocationApi } from '../location/location.api';
import { riderLocationBody, type RiderLocationBody } from '../location/rider-fix';
import { announceBackgroundOffer } from '../ride-offer/alert';
import { createRideOfferApi, type RideOffer, type RideOfferPoll } from '../ride-offer/api';
import { publishRideOffer } from '../ride-offer/state';

export const dutyTaskName = 'medmate-rider-duty';

const fallbackMs = 10_000;

export type DutyFix = {
  coords: {
    latitude: number;
    longitude: number;
    accuracy?: number | null;
    speed?: number | null;
    heading?: number | null;
  };
};

type DutyApis = {
  now: () => number;
  post: (token: string, body: RiderLocationBody) => Promise<number>;
  poll: (token: string) => Promise<RideOfferPoll>;
  onOffer: (offer: RideOffer | null) => void;
  onOffline: () => void;
};

type Pace = { pingAt: number; pollAt: number };

let token: string | null = null;
let pace: Pace = { pingAt: 0, pollAt: 0 };
let apis: DutyApis | null = null;
let stopUpdates: () => Promise<void> = stopQuietly;
const offlineListeners = new Set<() => void>();

export function rememberDutyToken(next: string | null): void {
  if (token === next) return;
  token = next;
  pace = { pingAt: 0, pollAt: 0 };
}

export function subscribeDutyOffline(listener: () => void): () => void {
  offlineListeners.add(listener);
  return () => {
    offlineListeners.delete(listener);
  };
}

export function setDutyStop(stop: () => Promise<void>): void {
  stopUpdates = stop;
}

export function useDutyApis(next: DutyApis): void {
  apis = next;
}

export function resetDutyTask(): void {
  token = null;
  pace = { pingAt: 0, pollAt: 0 };
  apis = null;
  stopUpdates = stopQuietly;
  offlineListeners.clear();
}

export async function refreshDuty(fixes: DutyFix[]): Promise<void> {
  const access = token;
  if (!access) return;
  const latest = fixes[fixes.length - 1];
  const now = dutyApis().now();
  if (latest && now >= pace.pingAt) {
    const body = riderLocationBody(latest.coords);
    if (body) {
      try {
        const seconds = await dutyApis().post(access, body);
        if (token !== access) return;
        pace.pingAt = dutyApis().now() + waitMs(seconds);
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          dutyApis().onOffline();
          return;
        }
        if (token !== access) return;
        pace.pingAt = dutyApis().now() + fallbackMs;
      }
    }
  }
  if (token !== access) return;
  if (now < pace.pollAt) return;
  try {
    const result = await dutyApis().poll(access);
    if (token !== access) return;
    dutyApis().onOffer(result.offer);
    pace.pollAt = dutyApis().now() + waitMs(result.pollAfterSeconds);
  } catch {
    if (token !== access) return;
    pace.pollAt = dutyApis().now() + fallbackMs;
  }
}

export async function runDutyTask(event: TaskManager.TaskManagerTaskBody): Promise<void> {
  if (event.error) return;
  await refreshDuty(readFixes(event.data));
}

function stopQuietly(): Promise<void> {
  return Promise.resolve();
}

function dutyApis(): DutyApis {
  apis ??= liveApis();
  return apis;
}

function liveApis(): DutyApis {
  const locations = createLocationApi(configuredApiBaseUrl());
  const offers = createRideOfferApi(configuredApiBaseUrl());
  return {
    now: () => Date.now(),
    post: (access, body) => locations.post(access, body),
    poll: (access) => offers.poll(access),
    onOffer: (offer) => {
      publishRideOffer(offer);
      void announceBackgroundOffer(offer);
    },
    onOffline: () => {
      const listeners = [...offlineListeners];
      rememberDutyToken(null);
      for (const listener of listeners) listener();
      void stopUpdates().catch(() => undefined);
    },
  };
}

function waitMs(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 1) return fallbackMs;
  return seconds * 1000;
}

function readFixes(data: unknown): DutyFix[] {
  if (!isRecord(data) || !Array.isArray(data.locations)) return [];
  const fixes: DutyFix[] = [];
  for (const item of data.locations) {
    if (!isRecord(item) || !isRecord(item.coords)) continue;
    fixes.push({
      coords: {
        latitude: asNumber(item.coords.latitude),
        longitude: asNumber(item.coords.longitude),
        accuracy: optionalNumber(item.coords.accuracy),
        speed: optionalNumber(item.coords.speed),
        heading: optionalNumber(item.coords.heading),
      },
    });
  }
  return fixes;
}

function asNumber(value: unknown): number {
  return typeof value === 'number' ? value : Number.NaN;
}

function optionalNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null;
}

TaskManager.defineTask(dutyTaskName, (event) => runDutyTask(event));
