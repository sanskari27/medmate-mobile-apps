import { dailyBonusValue, perKmNote, perOrderValue } from './rates';

describe('rate labels', () => {
  it('prints the configured rupees and a dash when an amount is unset', () => {
    expect(perOrderValue(25)).toBe('from ₹25');
    expect(perOrderValue(null)).toBe('-');
    expect(perKmNote(6)).toBe('+ ₹6/km after 2 km, extra pickups, waiting, rain');
    expect(perKmNote(null)).toBe('+ -/km after 2 km, extra pickups, waiting, rain');
    expect(dailyBonusValue(300)).toBe('up to ₹300');
    expect(dailyBonusValue(null)).toBe('-');
  });
});
