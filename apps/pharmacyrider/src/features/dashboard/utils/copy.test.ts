import {
  activeOrderArrived,
  activeOrderAssigned,
  activeOrderAtCustomer,
  activeOrderOnTheWay,
  activeOrderStatus,
  offerDistance,
  onlineFor,
  rideOfferApproach,
  rideOfferDrop,
  rideOfferEarn,
  rideOfferSecondsLabel,
  rideOfferSecondsLeft,
  rideOfferTrip,
} from './copy';

describe('onlineFor', () => {
  it('counts whole minutes and hours on duty', () => {
    expect(onlineFor(0)).toBe('Online for 0m');
    expect(onlineFor(-1)).toBe('Online for 0m');
    expect(onlineFor(59_999)).toBe('Online for 0m');
    expect(onlineFor(60_000)).toBe('Online for 1m');
    expect(onlineFor(3_600_000)).toBe('Online for 1h 0m');
    expect(onlineFor(3_660_000)).toBe('Online for 1h 1m');
  });

  it('formats a nearby offer', () => {
    expect(offerDistance(800, 90)).toBe('800 m, 2 min');
    expect(offerDistance(1500, 20)).toBe('1.5 km, 1 min');
    expect(rideOfferEarn(35)).toBe('₹35');
    expect(rideOfferTrip(800)).toBe('800 m trip');
    expect(rideOfferTrip(3700)).toBe('3.7 km trip');
    expect(rideOfferApproach(2200, 660)).toBe('2.2 km · ~11 min');
    expect(rideOfferApproach(800, 20)).toBe('800 m · ~1 min');
    expect(rideOfferSecondsLeft('soon', 0)).toBe(0);
    expect(rideOfferSecondsLeft('2026-03-01T12:00:45Z', Date.parse('2026-03-01T12:00:46Z'))).toBe(
      0,
    );
    expect(rideOfferSecondsLeft('2026-03-01T12:00:45Z', Date.parse('2026-03-01T12:00:18Z'))).toBe(
      27,
    );
    expect(
      rideOfferSecondsLeft('2026-03-01T12:00:45Z', Date.parse('2026-03-01T12:00:43.200Z')),
    ).toBe(2);
    expect(rideOfferSecondsLabel(1)).toBe('1 second left');
    expect(rideOfferSecondsLabel(27)).toBe('27 seconds left');
    expect(rideOfferDrop('HSR Sector 4')).toBe('Drop · HSR Sector 4');
    expect(activeOrderStatus('RIDER_ASSIGNED')).toBe(activeOrderAssigned);
    expect(activeOrderStatus('RIDER_ARRIVED_PHARMACY')).toBe(activeOrderArrived);
    expect(activeOrderStatus('RIDER_ON_THE_WAY')).toBe(activeOrderOnTheWay);
    expect(activeOrderStatus('RIDER_ARRIVED_CUSTOMER')).toBe(activeOrderAtCustomer);
  });
});
