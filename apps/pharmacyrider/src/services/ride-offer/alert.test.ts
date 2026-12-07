import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';

import type { RideOffer } from './api';
import { announceBackgroundOffer, resetRideOfferAlert } from './alert';
import { dismissOfferOverlay, presentOfferOverlay } from './overlay';

jest.mock('./overlay', () => ({
  presentOfferOverlay: jest.fn(async () => false),
  dismissOfferOverlay: jest.fn(async () => undefined),
}));

const offer: RideOffer = {
  orderId: 'order-1',
  earnRupees: 35,
  distanceMeters: 2200,
  durationSeconds: 480,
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

function setState(state: string): void {
  Object.defineProperty(AppState, 'currentState', { configurable: true, get: () => state });
}

describe('announceBackgroundOffer', () => {
  beforeEach(() => {
    resetRideOfferAlert();
    setState('background');
    jest.mocked(Notifications.scheduleNotificationAsync).mockReset();
    jest.mocked(Notifications.scheduleNotificationAsync).mockResolvedValue('id');
    jest.mocked(presentOfferOverlay).mockReset();
    jest.mocked(presentOfferOverlay).mockResolvedValue(false);
    jest.mocked(dismissOfferOverlay).mockReset();
    jest.mocked(dismissOfferOverlay).mockResolvedValue(undefined);
  });

  it('posts one alert for a background offer and skips it while the app is open', async () => {
    setState('active');
    await announceBackgroundOffer(offer);
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();

    setState('background');
    await announceBackgroundOffer(offer);
    await announceBackgroundOffer(offer);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          title: 'You earn ₹35',
          body: '3.7 km trip',
          data: { type: 'order_available', id: 'order-1' },
        }),
      }),
    );

    await announceBackgroundOffer({ ...offer, orderId: 'order-2', tripMeters: 800 });
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({ title: 'You earn ₹35', body: '800 m trip' }),
      }),
    );
    await announceBackgroundOffer(null);
    expect(dismissOfferOverlay).toHaveBeenCalledTimes(1);
    await announceBackgroundOffer(offer);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(3);
  });

  it('shows the Android overlay instead of a banner when the phone allows it', async () => {
    jest.mocked(presentOfferOverlay).mockResolvedValueOnce(true);
    await announceBackgroundOffer(offer);
    await announceBackgroundOffer(offer);
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(presentOfferOverlay).toHaveBeenCalledTimes(1);
  });

  it('retries when the notification cannot be posted', async () => {
    jest.mocked(Notifications.scheduleNotificationAsync).mockImplementationOnce(async () => {
      await announceBackgroundOffer(null);
      throw new Error('busy');
    });
    await announceBackgroundOffer(offer);
    jest.mocked(Notifications.scheduleNotificationAsync).mockRejectedValueOnce(new Error('busy'));
    await announceBackgroundOffer(offer);
    await announceBackgroundOffer(offer);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(3);
  });
});
