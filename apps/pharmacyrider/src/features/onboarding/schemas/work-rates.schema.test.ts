import { parseWorkRates } from './work-rates.schema';

describe('parseWorkRates', () => {
  it('reads whole rupees and treats missing amounts as unset', () => {
    expect(
      parseWorkRates({
        perOrderRupees: '25',
        perKmRupees: '0',
        dailyBonuses: [{ orderCount: 10, bonusRupees: '300' }],
      }),
    ).toEqual({
      perOrderRupees: 25,
      perKmRupees: 0,
      dailyBonusRupees: 300,
    });
    expect(parseWorkRates({ perOrderRupees: 25, perKmRupees: 0, dailyBonusRupees: null })).toEqual({
      perOrderRupees: 25,
      perKmRupees: 0,
      dailyBonusRupees: null,
    });
    expect(parseWorkRates({})).toEqual({
      perOrderRupees: null,
      perKmRupees: null,
      dailyBonusRupees: null,
    });
    expect(parseWorkRates({ perOrderRupees: 100000 })).toEqual({
      perOrderRupees: 100000,
      perKmRupees: null,
      dailyBonusRupees: null,
    });
    expect(parseWorkRates({ dailyBonuses: [] })).toEqual({
      perOrderRupees: null,
      perKmRupees: null,
      dailyBonusRupees: null,
    });
  });

  it('rejects a body that is not three whole-rupee amounts', () => {
    expect(() => parseWorkRates(null)).toThrow('Work rates were not accepted');
    expect(() => parseWorkRates({ perOrderRupees: -1 })).toThrow('Work rates were not accepted');
    expect(() => parseWorkRates({ perKmRupees: 1.5 })).toThrow('Work rates were not accepted');
    expect(() => parseWorkRates({ dailyBonusRupees: 'nope' })).toThrow(
      'Work rates were not accepted',
    );
    expect(() => parseWorkRates({ perOrderRupees: 100001 })).toThrow(
      'Work rates were not accepted',
    );
    expect(() => parseWorkRates({ dailyBonuses: 'nope' })).toThrow('Work rates were not accepted');
    expect(() => parseWorkRates({ dailyBonuses: [null] })).toThrow('Work rates were not accepted');
  });
});
