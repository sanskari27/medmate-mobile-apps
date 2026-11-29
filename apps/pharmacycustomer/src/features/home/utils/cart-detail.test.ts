import type { CartStack } from '../types/cart-detail';
import {
  emptyCartDetail,
  isZero,
  itemCount,
  money,
  savings,
  stackDelivery,
  stackDistance,
  stackIds,
  stackInitials,
  stackTitle,
  stepsDone,
} from './cart-detail';

const stack: CartStack = {
  rank: 1,
  pharmacyCount: 2,
  estimatedTotal: '300.00',
  selected: true,
  pharmacies: [
    {
      pharmacyId: 'a',
      name: 'HealthFirst',
      distanceKm: 1.2,
      deliveryAmount: '0.00',
      payable: '150.00',
      problem: null,
    },
    {
      pharmacyId: 'b',
      name: 'Sri Sai',
      distanceKm: 2.4,
      deliveryAmount: '20.00',
      payable: '150.00',
      problem: null,
    },
  ],
};

describe('cart-detail helpers', () => {
  it('formats stack labels and money', () => {
    expect(stackTitle(stack)).toBe('HealthFirst + Sri Sai');
    expect(stackIds(stack)).toEqual(['a', 'b']);
    expect(stackInitials(stack)).toBe('HS');
    expect(stackDistance(stack)).toBe(2.4);
    expect(stackDelivery(stack)).toBe(20);
    expect(money('175.00')).toBe('₹175');
    expect(money('175.50')).toBe('₹175.50');
    expect(isZero('0.00')).toBe(true);
    expect(itemCount([{ qty: 2 }, { qty: 1 }])).toBe(3);
    expect(
      savings([
        { qty: 2, onlineMrp: '100.00', onlinePrice: '80.00' },
        { qty: 1, onlineMrp: null, onlinePrice: '10.00' },
      ]),
    ).toBe(40);
    expect(emptyCartDetail.checkoutAllowed).toBe(false);
    expect(
      stackDistance({
        ...stack,
        pharmacies: stack.pharmacies.map((pharmacy) => ({ ...pharmacy, distanceKm: null })),
      }),
    ).toBeNull();
    expect(savings([{ qty: 1, onlineMrp: '10.00', onlinePrice: '12.00' }])).toBe(0);
  });

  it('marks checkout steps from blockers', () => {
    expect(stepsDone(['EMPTY_CART'], true)).toEqual({
      cart: false,
      pharmacy: false,
      rx: false,
      pay: false,
    });
    expect(stepsDone(['NO_STACK', 'PRESCRIPTION_REQUIRED', 'SELECT_PAYMENT_METHOD'], false)).toEqual({
      cart: true,
      pharmacy: false,
      rx: false,
      pay: false,
    });
    expect(stepsDone([], false)).toEqual({
      cart: true,
      pharmacy: true,
      rx: true,
      pay: true,
    });
  });
});
