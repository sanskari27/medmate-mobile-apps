import { riderLocationBody } from './rider-fix';

describe('riderLocationBody', () => {
  it('keeps a valid fix and drops motion the server rejects', () => {
    expect(
      riderLocationBody({ latitude: 12.9, longitude: 77.6, accuracy: 12, speed: 4, heading: 90 }),
    ).toEqual({ latitude: 12.9, longitude: 77.6, accuracy: 12, speed: 4, heading: 90 });
    expect(
      riderLocationBody({
        latitude: 12.9,
        longitude: 77.6,
        accuracy: 2000,
        speed: -1,
        heading: -1,
      }),
    ).toEqual({ latitude: 12.9, longitude: 77.6 });
    expect(riderLocationBody({ latitude: 91, longitude: 77.6 })).toBeNull();
    expect(riderLocationBody({ latitude: 12, longitude: 181 })).toBeNull();
    expect(
      riderLocationBody({ latitude: 12, longitude: 77, accuracy: 0, speed: 60, heading: 360 }),
    ).toEqual({ latitude: 12, longitude: 77, accuracy: 0, speed: 60, heading: 360 });
  });
});
