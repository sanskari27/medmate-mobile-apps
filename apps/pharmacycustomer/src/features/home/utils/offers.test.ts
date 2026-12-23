import type { NearbyPharmacy } from '../types/home';
import type { StoreCoupon } from '../types/shelf';
import { offersFailed, offersFlatNeed, offersPercentNeed } from './copy';
import {
  bestCouponId,
  collectOffers,
  couponFigure,
  couponOffLabel,
  couponRequirement,
  normalizeCode,
  sameCode,
} from './offers';

const pharmacy = (id: string, online = true): NearbyPharmacy => ({
  pharmacyId: id,
  name: id,
  address: null,
  city: null,
  state: null,
  pincode: null,
  latitude: 12.9,
  longitude: 77.6,
  distanceKm: 1,
  acceptOnlineOrders: online,
  licenceNumber: null,
  pharmacistName: null,
  openingHours: [],
  closed: false,
  closesOn: null,
  deliveryCharge: { amount: '0.00', distanceKm: 1 },
  image: null,
  banner: null,
  openAllHours: true,
  opensAt: null,
});

const coupon = (overrides: Partial<StoreCoupon> = {}): StoreCoupon => ({
  id: 'c1',
  code: 'SAVE25',
  title: '25% off',
  discountType: 'pct',
  discountValue: '25.00',
  ...overrides,
});

describe('offers helpers', () => {
  it('collects unique coupons and ignores offline or failed pharmacy reads', async () => {
    await expect(collectOffers([pharmacy('a', false)], async () => [coupon()])).resolves.toEqual(
      [],
    );

    const read = jest
      .fn()
      .mockResolvedValueOnce([
        coupon(),
        coupon({ id: 'c2', code: 'FLAT', discountType: 'flat', discountValue: '50.00' }),
      ])
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce([
        coupon({ id: 'c2', code: 'FLAT', discountType: 'flat', discountValue: '50.00' }),
      ]);

    await expect(
      collectOffers([pharmacy('a'), pharmacy('b'), pharmacy('c')], read),
    ).resolves.toEqual([
      coupon(),
      coupon({ id: 'c2', code: 'FLAT', discountType: 'flat', discountValue: '50.00' }),
    ]);

    await expect(
      collectOffers(
        [pharmacy('a'), pharmacy('b')],
        jest.fn(async () => {
          throw new Error('down');
        }),
      ),
    ).rejects.toThrow(offersFailed);
  });

  it('ranks percent coupons above flat and formats figures', () => {
    expect(bestCouponId([])).toBeNull();
    expect(
      bestCouponId([
        coupon({ id: 'flat', discountType: 'flat', discountValue: '80.00' }),
        coupon({ id: 'pct', discountType: 'pct', discountValue: '10.00' }),
        coupon({ id: 'pct2', discountType: 'pct', discountValue: '12.50' }),
      ]),
    ).toBe('pct2');
    expect(couponFigure(coupon())).toBe('25%');
    expect(couponFigure(coupon({ discountType: 'flat', discountValue: '50.00' }))).toBe('₹50');
    expect(couponFigure(coupon({ discountValue: '12.50' }))).toBe('12.5%');
    expect(couponFigure(coupon({ discountValue: 'bad' }))).toBe('0%');
    expect(couponOffLabel(coupon())).toContain('OFF');
    expect(couponRequirement(coupon())).toBe(offersPercentNeed);
    expect(couponRequirement(coupon({ discountType: 'flat' }))).toBe(offersFlatNeed);
    expect(normalizeCode('  ab12  ')).toBe('AB12');
    expect(sameCode('ab12', null)).toBe(false);
    expect(sameCode('ab12', 'AB12')).toBe(true);
  });
});
