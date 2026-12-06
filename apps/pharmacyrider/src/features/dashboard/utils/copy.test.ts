import { offerDistance, onlineFor } from './copy';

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
  });
});
