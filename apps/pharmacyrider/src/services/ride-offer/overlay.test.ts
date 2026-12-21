import * as ExpoModules from 'expo-modules-core';
import { Alert, AppState, Platform } from 'react-native';

import { brand, gold, mint, semantic } from '@medmate/theme';

import {
  offerOverlayAllow,
  offerOverlayBody,
  offerOverlayNotNow,
  offerOverlayTitle,
  rideOfferCod,
  rideOfferPacked,
  rideOfferPaid,
  rideOfferPrescription,
} from '../../features/dashboard/utils/copy';
import type { RideOffer } from './api';
import {
  dismissOfferOverlay,
  overlayPayload,
  presentOfferOverlay,
  promptOfferOverlay,
  resetOfferOverlay,
  setOfferOverlayBusy,
  setOfferOverlayNative,
  subscribeOfferOverlay,
  watchOfferOverlayDismissal,
  type OfferOverlayAnswer,
} from './overlay';

const offer: RideOffer = {
  orderId: 'order-1',
  earnRupees: 35,
  distanceMeters: 2200,
  durationSeconds: 660,
  tripMeters: 3700,
  tripDurationSeconds: 900,
  pickupCount: 1,
  pharmacyName: 'CityCare Chemists',
  pharmacyArea: 'Bengaluru',
  dropArea: 'HSR Sector 4',
  requiresPrescription: true,
  expiresAt: '2026-03-01T12:00:45Z',
  pharmacyLatitude: 12.97,
  pharmacyLongitude: 77.62,
  dropLatitude: null,
  dropLongitude: null,
  cashOnDelivery: false,
};

type AlertButton = { text?: string; onPress?: () => void };

function nativeMock() {
  return {
    present: jest.fn(async () => true),
    dismiss: jest.fn(async () => undefined),
    setBusy: jest.fn(async () => undefined),
    accessGranted: jest.fn(async () => false),
    openAccessSettings: jest.fn(async () => undefined),
    addListener: jest.fn(
      (_event: 'onAnswer', _listener: (event: { kind?: string; orderId?: string }) => void) => ({
        remove: jest.fn(),
      }),
    ),
  };
}

describe('offer overlay', () => {
  const platform = Platform.OS;

  beforeEach(() => {
    resetOfferOverlay();
    Platform.OS = 'android';
  });

  afterEach(() => {
    resetOfferOverlay();
    Platform.OS = platform;
    jest.restoreAllMocks();
  });

  it('builds the same offer copy the sheet shows', () => {
    const payload = overlayPayload(offer);
    expect(payload).toMatchObject({
      orderId: 'order-1',
      earn: '₹35',
      trip: '3.7 km trip',
      approach: '2.2 km · ~11 min',
      pharmacyMeta: `Bengaluru · ${rideOfferPacked}`,
      drop: 'Drop · HSR Sector 4',
      expiresAtMs: Date.parse(offer.expiresAt),
      colors: {
        scrim: semantic.scrim,
        forest: brand.forest,
        gold: gold[300],
        route: mint[50],
        border: semantic.borderStrong,
      },
    });
    expect(payload.chips.map((chip) => chip.label)).toEqual([rideOfferPrescription, rideOfferPaid]);
    expect(payload.chips[0]).toMatchObject({
      color: semantic.danger,
      backgroundColor: semantic.dangerMuted,
    });

    const cod = overlayPayload({
      ...offer,
      requiresPrescription: false,
      pharmacyArea: '',
      cashOnDelivery: true,
      expiresAt: 'later',
    });
    expect(cod.pharmacyMeta).toBe(rideOfferPacked);
    expect(cod.expiresAtMs).toBe(0);
    expect(cod.chips).toEqual([
      {
        label: rideOfferCod,
        color: gold.ink,
        backgroundColor: gold[100],
      },
    ]);
  });

  it('presents on Android and ignores a missing or failed native module', async () => {
    expect(await presentOfferOverlay(offer)).toBe(false);

    const mod = nativeMock();
    setOfferOverlayNative(mod);
    await expect(presentOfferOverlay(offer)).resolves.toBe(true);
    expect(mod.present).toHaveBeenCalledWith(overlayPayload(offer));

    mod.present.mockResolvedValueOnce(false);
    await expect(presentOfferOverlay(offer)).resolves.toBe(false);
    mod.present.mockRejectedValueOnce(new Error('window'));
    await expect(presentOfferOverlay(offer)).resolves.toBe(false);

    Platform.OS = 'ios';
    await expect(presentOfferOverlay(offer)).resolves.toBe(false);
    expect(mod.present).toHaveBeenCalledTimes(3);

    setOfferOverlayNative(null);
    Platform.OS = 'android';
    await expect(presentOfferOverlay(offer)).resolves.toBe(false);
    await dismissOfferOverlay();
    await setOfferOverlayBusy(false);
  });

  it('dismisses and unlocks the buttons, and swallows a native failure', async () => {
    const mod = nativeMock();
    setOfferOverlayNative(mod);
    await dismissOfferOverlay();
    await setOfferOverlayBusy(true);
    expect(mod.dismiss).toHaveBeenCalledTimes(1);
    expect(mod.setBusy).toHaveBeenCalledWith(true);

    mod.dismiss.mockRejectedValueOnce(new Error('gone'));
    mod.setBusy.mockRejectedValueOnce(new Error('gone'));
    await dismissOfferOverlay();
    await setOfferOverlayBusy(false);
  });

  it('forwards an overlay answer and ignores a malformed event', () => {
    let emit: (event: { kind?: string; orderId?: string }) => void = () => undefined;
    const mod = nativeMock();
    mod.addListener.mockImplementation((_event, listener) => {
      emit = listener;
      return { remove: jest.fn() };
    });
    setOfferOverlayNative(mod);
    const seen: OfferOverlayAnswer[] = [];
    const stop = subscribeOfferOverlay((kind) => {
      seen.push(kind);
    });
    const again = subscribeOfferOverlay((kind) => {
      seen.push(kind);
    });
    emit({ kind: 'approve', orderId: 'order-1' });
    emit({ kind: 'wait', orderId: 'order-1' });
    emit({ kind: 'deny' });
    expect(seen).toEqual(['approve', 'approve']);
    expect(mod.addListener).toHaveBeenCalledTimes(1);
    stop();
    again();
    emit({ kind: 'deny', orderId: 'order-1' });
    expect(seen).toEqual(['approve', 'approve']);
  });

  it('hides the overlay when the app is opened', () => {
    const mod = nativeMock();
    setOfferOverlayNative(mod);
    let change: ((state: string) => void) | undefined;
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      change = listener as (state: string) => void;
      return { remove };
    });
    const stop = watchOfferOverlayDismissal();
    change?.('background');
    change?.('active');
    expect(mod.dismiss).toHaveBeenCalledTimes(1);
    stop();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('asks once for permission to draw over other apps', async () => {
    const buttons: AlertButton[] = [];
    let dismiss: (() => void) | undefined;
    jest.spyOn(Alert, 'alert').mockImplementation((_title, _body, next, options) => {
      buttons.splice(0, buttons.length, ...((next ?? []) as AlertButton[]));
      dismiss = options?.onDismiss;
    });
    const mod = nativeMock();
    setOfferOverlayNative(mod);

    Platform.OS = 'ios';
    await promptOfferOverlay();
    expect(Alert.alert).not.toHaveBeenCalled();

    Platform.OS = 'android';
    setOfferOverlayNative(null);
    await promptOfferOverlay();
    expect(Alert.alert).not.toHaveBeenCalled();

    setOfferOverlayNative(mod);
    mod.accessGranted.mockRejectedValueOnce(new Error('settings'));
    await promptOfferOverlay();
    expect(Alert.alert).not.toHaveBeenCalled();

    mod.accessGranted.mockResolvedValueOnce(true);
    await promptOfferOverlay();
    await promptOfferOverlay();
    expect(mod.accessGranted).toHaveBeenCalledTimes(2);
    expect(Alert.alert).not.toHaveBeenCalled();

    resetOfferOverlay();
    setOfferOverlayNative(mod);
    mod.accessGranted.mockResolvedValue(false);
    const declined = promptOfferOverlay();
    await Promise.resolve();
    expect(Alert.alert).toHaveBeenCalledWith(
      offerOverlayTitle,
      offerOverlayBody,
      expect.any(Array),
      expect.objectContaining({ cancelable: true }),
    );
    buttons.find((button) => button.text === offerOverlayNotNow)?.onPress?.();
    await declined;
    expect(mod.openAccessSettings).not.toHaveBeenCalled();

    const allowed = promptOfferOverlay();
    await allowed;
    expect(Alert.alert).toHaveBeenCalledTimes(1);

    resetOfferOverlay();
    setOfferOverlayNative(mod);
    const opening = promptOfferOverlay();
    await Promise.resolve();
    buttons.find((button) => button.text === offerOverlayAllow)?.onPress?.();
    await opening;
    expect(mod.openAccessSettings).toHaveBeenCalledTimes(1);

    resetOfferOverlay();
    setOfferOverlayNative(mod);
    const blocked = promptOfferOverlay();
    await Promise.resolve();
    mod.openAccessSettings.mockRejectedValueOnce(new Error('blocked'));
    buttons.find((button) => button.text === offerOverlayAllow)?.onPress?.();
    await blocked;
    expect(mod.openAccessSettings).toHaveBeenCalledTimes(2);

    resetOfferOverlay();
    setOfferOverlayNative(mod);
    const cancelled = promptOfferOverlay();
    await Promise.resolve();
    dismiss?.();
    await cancelled;
  });

  it('treats a missing native module as unavailable', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.spyOn(ExpoModules, 'requireOptionalNativeModule').mockImplementation(() => {
      throw new Error('missing');
    });
    setOfferOverlayNative(undefined);
    await expect(presentOfferOverlay(offer)).resolves.toBe(false);

    jest.spyOn(ExpoModules, 'requireOptionalNativeModule').mockReturnValue(null);
    await expect(presentOfferOverlay(offer)).resolves.toBe(false);
    await promptOfferOverlay();
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});
