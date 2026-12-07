import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';

import type { RideOffer } from './api';
import { dismissOfferOverlay, presentOfferOverlay } from './overlay';

function formatMeters(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

let announced: string | null = null;

export function resetRideOfferAlert(): void {
  announced = null;
}

export async function announceBackgroundOffer(offer: RideOffer | null): Promise<void> {
  if (!offer) {
    announced = null;
    await dismissOfferOverlay();
    return;
  }
  if (AppState.currentState === 'active') return;
  if (announced === offer.orderId) return;
  announced = offer.orderId;
  try {
    if (await presentOfferOverlay(offer)) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `You earn ₹${offer.earnRupees}`,
        body: `${formatMeters(offer.tripMeters)} trip`,
        data: { type: 'order_available', id: offer.orderId },
      },
      trigger: null,
    });
  } catch {
    if (announced === offer.orderId) announced = null;
  }
}
