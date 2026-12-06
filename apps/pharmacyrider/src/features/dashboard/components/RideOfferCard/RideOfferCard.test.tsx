import { act, fireEvent, render } from '@testing-library/react-native';

import { ApiError } from '../../../../services/api/problem';
import type { RideOfferApi } from '../../../../services/ride-offer/api';
import { publishRideOffer, resetRideOffers } from '../../../../services/ride-offer/state';
import { offerDistance, rideOfferApprove, rideOfferDeny, rideOfferTitle } from '../../utils/copy';
import { RideOfferCard } from './RideOfferCard';

const offer = {
  orderId: 'order-1',
  distanceMeters: 800,
  durationSeconds: 90,
  expiresAt: '2026-03-01T12:00:45Z',
};

function api(partial: Partial<RideOfferApi>): RideOfferApi {
  return {
    poll: jest.fn(),
    approve: jest.fn(async () => undefined),
    deny: jest.fn(async () => ({ pollAfterSeconds: 10, offer: null })),
    ...partial,
  };
}

describe('RideOfferCard', () => {
  beforeEach(() => {
    resetRideOffers();
  });

  it('approves the offered ride and hides it', async () => {
    const offers = api({});
    publishRideOffer(offer);
    const view = render(<RideOfferCard token="token" offers={offers} />);
    expect(view.getByText(rideOfferTitle)).toBeTruthy();
    expect(view.getByText(offerDistance(800, 90))).toBeTruthy();
    fireEvent.press(view.getByLabelText(rideOfferApprove));
    await act(async () => {
      await Promise.resolve();
    });
    expect(offers.approve).toHaveBeenCalledWith('token', 'order-1');
    expect(view.queryByText(rideOfferTitle)).toBeNull();
  });

  it('deny replaces the request with the next one from the server', async () => {
    const next = { ...offer, orderId: 'order-2', distanceMeters: 1500, durationSeconds: 20 };
    const offers = api({
      deny: jest.fn(async () => ({ pollAfterSeconds: 10, offer: next })),
    });
    publishRideOffer(offer);
    const view = render(<RideOfferCard token="token" offers={offers} />);
    fireEvent.press(view.getByLabelText(rideOfferDeny));
    expect(await view.findByText(offerDistance(1500, 20))).toBeTruthy();
    expect(offers.deny).toHaveBeenCalledWith('token', 'order-1');
  });

  it('keeps the request when the answer fails', async () => {
    const offers = api({
      approve: jest.fn(async () => {
        throw new ApiError(409, 'Conflict', 'Ride offer has expired');
      }),
    });
    publishRideOffer(offer);
    const view = render(<RideOfferCard token="token" offers={offers} />);
    fireEvent.press(view.getByLabelText(rideOfferApprove));
    expect(await view.findByText('Ride offer has expired')).toBeTruthy();
    expect(view.getByText(rideOfferTitle)).toBeTruthy();
  });
});
