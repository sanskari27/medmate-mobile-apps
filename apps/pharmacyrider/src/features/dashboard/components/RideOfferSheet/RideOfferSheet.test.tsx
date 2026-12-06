import { act, fireEvent, render } from '@testing-library/react-native';
import { AppState, Modal } from 'react-native';

import { ApiError } from '../../../../services/api/problem';
import { readCurrentPin } from '../../../../services/location/current-pin';
import type { RideOffer, RideOfferApi } from '../../../../services/ride-offer/api';
import { publishRideOffer, resetRideOffers } from '../../../../services/ride-offer/state';
import { subscribeActiveRide } from '../../active-ride';
import { publishOfferWake, resetOfferWake } from '../../../../services/ride-offer/wake';
import {
  rideOfferAccept,
  rideOfferAddressLater,
  rideOfferApproach,
  rideOfferCod,
  rideOfferDecline,
  rideOfferDeclineNote,
  rideOfferDrop,
  rideOfferEarn,
  rideOfferEarnLabel,
  rideOfferPacked,
  rideOfferNewOrder,
  rideOfferPaid,
  rideOfferPrescription,
  rideOfferSecondsLabel,
  rideOfferTrip,
} from '../../utils/copy';
import { RideOfferSheet, rideOfferMapTestId } from './RideOfferSheet';

jest.mock('../../../../services/location/current-pin', () => ({
  readCurrentPin: jest.fn(async () => null),
}));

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
  cashOnDelivery: false,
};

function api(partial: Partial<RideOfferApi>): RideOfferApi {
  return {
    poll: jest.fn(async () => ({ pollAfterSeconds: 10, offer: null })),
    approve: jest.fn(async () => undefined),
    deny: jest.fn(async () => ({ pollAfterSeconds: 10, offer: null })),
    ...partial,
  };
}

describe('RideOfferSheet', () => {
  beforeEach(() => {
    resetRideOffers();
    resetOfferWake();
    jest.mocked(readCurrentPin).mockReset();
    jest.mocked(readCurrentPin).mockResolvedValue(null);
    jest.spyOn(AppState, 'addEventListener').mockImplementation(() => {
      return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.mocked(AppState.addEventListener).mockRestore();
  });

  it('accepts the offered ride and hides the sheet', async () => {
    const offers = api({});
    publishRideOffer(offer);
    const view = render(<RideOfferSheet token="token" offers={offers} />);
    expect(view.getByText(rideOfferNewOrder)).toBeTruthy();
    expect(view.getByLabelText(rideOfferSecondsLabel(0))).toBeTruthy();
    expect(view.getByText(rideOfferEarnLabel)).toBeTruthy();
    expect(view.getByText(rideOfferEarn(35))).toBeTruthy();
    expect(view.getByText(rideOfferTrip(3700))).toBeTruthy();
    expect(view.getByText(rideOfferApproach(2200, 660))).toBeTruthy();
    expect(view.getByText(rideOfferPrescription)).toBeTruthy();
    expect(view.getByText(rideOfferPaid)).toBeTruthy();
    expect(view.getByLabelText('12.97,77.62')).toBeTruthy();
    expect(view.getByText('CityCare Chemists')).toBeTruthy();
    expect(view.getByText(`Bengaluru · ${rideOfferPacked}`)).toBeTruthy();
    expect(view.getByText(rideOfferDrop('HSR Sector 4'))).toBeTruthy();
    expect(view.getByText(rideOfferAddressLater)).toBeTruthy();
    expect(view.getByText(rideOfferDeclineNote)).toBeTruthy();
    fireEvent(view.UNSAFE_getByType(Modal), 'requestClose');
    const seen = jest.fn();
    const stop = subscribeActiveRide(seen);
    fireEvent.press(view.getByLabelText(rideOfferAccept));
    await act(async () => {
      await Promise.resolve();
    });
    expect(offers.approve).toHaveBeenCalledWith('token', 'order-1');
    expect(seen).toHaveBeenCalledTimes(1);
    stop();
    expect(view.queryByText(rideOfferEarnLabel)).toBeNull();
  });

  it('decline replaces the request with the next one from the server', async () => {
    const next = {
      ...offer,
      orderId: 'order-2',
      requiresPrescription: false,
      pharmacyArea: '',
      cashOnDelivery: true,
    };
    const offers = api({
      deny: jest.fn(async () => ({ pollAfterSeconds: 10, offer: next })),
    });
    publishRideOffer(offer);
    const view = render(<RideOfferSheet token="token" offers={offers} />);
    fireEvent.press(view.getByLabelText(rideOfferDecline));
    expect(await view.findByText(rideOfferCod)).toBeTruthy();
    expect(view.queryByText(rideOfferPaid)).toBeNull();
    expect(view.queryByText(rideOfferPrescription)).toBeNull();
    expect(view.getByText(rideOfferPacked)).toBeTruthy();
    expect(offers.deny).toHaveBeenCalledWith('token', 'order-1');
  });

  it('keeps the request when the answer fails', async () => {
    const offers = api({
      approve: jest.fn(async () => {
        throw new ApiError(409, 'Conflict', 'Ride offer has expired');
      }),
    });
    publishRideOffer(offer);
    const view = render(<RideOfferSheet token="token" offers={offers} />);
    const seen = jest.fn();
    const stop = subscribeActiveRide(seen);
    fireEvent.press(view.getByLabelText(rideOfferAccept));
    expect(await view.findByText('Ride offer has expired')).toBeTruthy();
    expect(seen).not.toHaveBeenCalled();
    stop();
    expect(view.getByText(rideOfferEarnLabel)).toBeTruthy();
  });

  it('shows a published offer without polling when there is no session', () => {
    const offers = api({});
    publishRideOffer(offer);
    const view = render(<RideOfferSheet token="" offers={offers} />);
    publishOfferWake();
    expect(offers.poll).not.toHaveBeenCalled();
    expect(view.getByText(rideOfferEarnLabel)).toBeTruthy();
  });

  it('polls when a push arrives and ignores a failed poll', async () => {
    const offers = api({
      poll: jest
        .fn()
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce({ pollAfterSeconds: 10, offer }),
    });
    const view = render(<RideOfferSheet token="token" offers={offers} />);
    await act(async () => {
      publishOfferWake();
    });
    expect(view.queryByText(rideOfferEarnLabel)).toBeNull();
    await act(async () => {
      publishOfferWake();
      await Promise.resolve();
    });
    expect(view.getByText('CityCare Chemists')).toBeTruthy();
  });

  it('counts down the seconds left on the offer', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-03-01T12:00:18.000Z'));
    publishRideOffer(offer);
    const view = render(<RideOfferSheet token="" offers={api({})} />);
    expect(view.getByText(rideOfferNewOrder)).toBeTruthy();
    expect(view.getByLabelText(rideOfferSecondsLabel(27))).toBeTruthy();
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(view.getByLabelText(rideOfferSecondsLabel(26))).toBeTruthy();
    view.unmount();
  });

  it('draws the ride from the rider to the pharmacy', async () => {
    jest.mocked(readCurrentPin).mockResolvedValue({ latitude: 12.9, longitude: 77.6 });
    publishRideOffer(offer);
    const view = render(<RideOfferSheet token="" offers={api({})} />);
    expect(await view.findByLabelText('12.9,77.6 to 12.97,77.62')).toBeTruthy();
  });

  it('ignores a location that arrives after the sheet closes', async () => {
    let resolvePin: (pin: { latitude: number; longitude: number } | null) => void = () => undefined;
    jest.mocked(readCurrentPin).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePin = resolve;
        }),
    );
    publishRideOffer(offer);
    const view = render(<RideOfferSheet token="" offers={api({})} />);
    view.unmount();
    await act(async () => {
      resolvePin({ latitude: 12.9, longitude: 77.6 });
    });
  });

  it('hides the map when the pharmacy has no pin', () => {
    publishRideOffer({ ...offer, pharmacyLatitude: null, pharmacyLongitude: null });
    const view = render(<RideOfferSheet token="" offers={api({})} />);
    expect(view.queryByTestId(rideOfferMapTestId)).toBeNull();
    expect(view.getByText(rideOfferPaid)).toBeTruthy();
  });
});
