import { offerMapRegion, pharmacyPin } from './offer-map';

const pharmacy = { latitude: 12.97, longitude: 77.62 };

describe('offer map', () => {
  it('drops a pin only when both coordinates are present', () => {
    expect(pharmacyPin(null, null)).toBeNull();
    expect(pharmacyPin(12.97, null)).toBeNull();
    expect(pharmacyPin(null, 77.62)).toBeNull();
    expect(pharmacyPin(12.97, 77.62)).toEqual(pharmacy);
  });

  it('frames the pharmacy alone, and both ends of the ride', () => {
    expect(offerMapRegion(null, pharmacy)).toEqual({
      ...pharmacy,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    });
    const rider = { latitude: 12.9, longitude: 77.62 };
    const framed = offerMapRegion(rider, pharmacy);
    expect(framed.latitude).toBeCloseTo(12.935);
    expect(framed.longitude).toBe(77.62);
    expect(framed.latitudeDelta).toBeCloseTo(0.126);
    expect(framed.longitudeDelta).toBe(0.012);
    const drop = { latitude: 28.4595, longitude: 77.0266 };
    const withDrop = offerMapRegion(null, pharmacy, drop);
    expect(withDrop.latitude).toBeCloseTo((12.97 + 28.4595) / 2);
    expect(withDrop.longitude).toBeCloseTo((77.62 + 77.0266) / 2);
  });
});
