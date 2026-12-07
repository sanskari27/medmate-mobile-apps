import { brand, gold, mint, semantic } from '@medmate/theme';
import * as ExpoModules from 'expo-modules-core';
import { Alert, AppState, Platform } from 'react-native';

import {
  offerOverlayAllow,
  offerOverlayBody,
  offerOverlayNotNow,
  offerOverlayTitle,
  rideOfferAccept,
  rideOfferAddressLater,
  rideOfferApproach,
  rideOfferCod,
  rideOfferDecline,
  rideOfferDeclineNote,
  rideOfferDrop,
  rideOfferEarn,
  rideOfferEarnLabel,
  rideOfferNewOrder,
  rideOfferPacked,
  rideOfferPaid,
  rideOfferPrescription,
  rideOfferTrip,
} from '../../features/dashboard/utils/copy';
import type { RideOffer } from './api';

export type OfferOverlayAnswer = 'approve' | 'deny';

type OverlayChip = { label: string; color: string; backgroundColor: string };

type OverlayPayload = {
  orderId: string;
  title: string;
  earnLabel: string;
  earn: string;
  trip: string;
  approach: string;
  pharmacyName: string;
  pharmacyMeta: string;
  drop: string;
  dropMeta: string;
  decline: string;
  accept: string;
  note: string;
  expiresAtMs: number;
  chips: OverlayChip[];
  colors: {
    scrim: string;
    surface: string;
    forest: string;
    gold: string;
    text: string;
    muted: string;
    onBrand: string;
    green: string;
    danger: string;
    route: string;
    border: string;
  };
};

type OverlayAnswerEvent = { kind?: string; orderId?: string };

type OfferOverlayNative = {
  present(payload: OverlayPayload): Promise<boolean>;
  dismiss(): Promise<void>;
  setBusy(busy: boolean): Promise<void>;
  accessGranted(): Promise<boolean>;
  openAccessSettings(): Promise<void>;
  addListener(event: 'onAnswer', listener: (event: OverlayAnswerEvent) => void): { remove(): void };
};

type AnswerListener = (kind: OfferOverlayAnswer, orderId: string) => void;

let nativeOverride: OfferOverlayNative | null | undefined;
let asked = false;
let attached: { remove(): void } | null = null;
const listeners = new Set<AnswerListener>();

export function setOfferOverlayNative(next: OfferOverlayNative | null | undefined): void {
  attached?.remove();
  attached = null;
  nativeOverride = next;
}

export function resetOfferOverlay(): void {
  setOfferOverlayNative(undefined);
  asked = false;
  listeners.clear();
}

export function subscribeOfferOverlay(listener: AnswerListener): () => void {
  listeners.add(listener);
  attachNative();
  return () => {
    listeners.delete(listener);
  };
}

export function watchOfferOverlayDismissal(): () => void {
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') void dismissOfferOverlay();
  });
  return () => subscription.remove();
}

export async function presentOfferOverlay(offer: RideOffer): Promise<boolean> {
  const mod = native();
  if (!mod || Platform.OS !== 'android') return false;
  attachNative();
  try {
    return await mod.present(overlayPayload(offer));
  } catch {
    return false;
  }
}

export async function dismissOfferOverlay(): Promise<void> {
  const mod = native();
  if (!mod) return;
  try {
    await mod.dismiss();
  } catch {
    return;
  }
}

export async function setOfferOverlayBusy(busy: boolean): Promise<void> {
  const mod = native();
  if (!mod) return;
  try {
    await mod.setBusy(busy);
  } catch {
    return;
  }
}

/** Asks once per process for permission to draw the order sheet over other apps. */
export async function promptOfferOverlay(): Promise<void> {
  if (Platform.OS !== 'android' || asked) return;
  const mod = native();
  if (!mod) return;
  let granted = false;
  try {
    granted = await mod.accessGranted();
  } catch {
    return;
  }
  asked = true;
  if (granted) return;
  await new Promise<void>((resolve) => {
    Alert.alert(
      offerOverlayTitle,
      offerOverlayBody,
      [
        { text: offerOverlayNotNow, style: 'cancel', onPress: () => resolve() },
        {
          text: offerOverlayAllow,
          onPress: () => {
            void mod
              .openAccessSettings()
              .catch(() => undefined)
              .finally(resolve);
          },
        },
      ],
      { cancelable: true, onDismiss: () => resolve() },
    );
  });
}

export function overlayPayload(offer: RideOffer): OverlayPayload {
  const expiresAtMs = Date.parse(offer.expiresAt);
  return {
    orderId: offer.orderId,
    title: rideOfferNewOrder,
    earnLabel: rideOfferEarnLabel,
    earn: rideOfferEarn(offer.earnRupees),
    trip: rideOfferTrip(offer.tripMeters),
    approach: rideOfferApproach(offer.distanceMeters, offer.durationSeconds),
    pharmacyName: offer.pharmacyName,
    pharmacyMeta: offer.pharmacyArea
      ? `${offer.pharmacyArea} · ${rideOfferPacked}`
      : rideOfferPacked,
    drop: rideOfferDrop(offer.dropArea),
    dropMeta: rideOfferAddressLater,
    decline: rideOfferDecline,
    accept: rideOfferAccept,
    note: rideOfferDeclineNote,
    expiresAtMs: Number.isFinite(expiresAtMs) ? expiresAtMs : 0,
    chips: offerChips(offer),
    colors: {
      scrim: semantic.scrim,
      surface: semantic.surface,
      forest: brand.forest,
      gold: gold[300],
      text: semantic.text,
      muted: semantic.textMuted,
      onBrand: semantic.textOnBrand,
      green: brand.green,
      danger: semantic.danger,
      route: mint[50],
      border: semantic.borderStrong,
    },
  };
}

function offerChips(offer: RideOffer): OverlayChip[] {
  const chips: OverlayChip[] = [];
  if (offer.requiresPrescription) {
    chips.push({
      label: rideOfferPrescription,
      color: semantic.danger,
      backgroundColor: semantic.dangerMuted,
    });
  }
  chips.push({
    label: offer.cashOnDelivery ? rideOfferCod : rideOfferPaid,
    color: offer.cashOnDelivery ? gold.ink : brand.green,
    backgroundColor: offer.cashOnDelivery ? gold[100] : mint[100],
  });
  return chips;
}

function attachNative(): void {
  if (attached) return;
  const mod = native();
  if (!mod) return;
  attached = mod.addListener('onAnswer', (event) => {
    if (event.kind !== 'approve' && event.kind !== 'deny') return;
    if (!event.orderId) return;
    for (const listener of listeners) listener(event.kind, event.orderId);
  });
}

function native(): OfferOverlayNative | null {
  if (nativeOverride !== undefined) return nativeOverride;
  try {
    return ExpoModules.requireOptionalNativeModule<OfferOverlayNative>('OfferOverlay');
  } catch {
    return null;
  }
}
