import { emptyCartDetail } from '../utils/cart-detail';
import { parseCartDetail, parsePlacedOrder } from './cart-detail.schema';

const cartBody = {
  lines: [
    {
      productId: 'P1',
      name: 'Moov',
      image: 'https://cdn.example/moov.png',
      qty: 2,
      assignedPharmacyId: 'ph-1',
      onlineMrp: '100.00',
      onlinePrice: '80.00',
      lineTotal: '160.00',
      available: true,
      requiresPrescription: false,
      alternatives: [],
    },
  ],
  stacks: [
    {
      rank: 1,
      pharmacyCount: 1,
      estimatedTotal: '165.00',
      selected: true,
      pharmacies: [
        {
          pharmacyId: 'ph-1',
          name: 'HealthFirst',
          distanceKm: 1.2,
          assignedProductIds: ['P1'],
          merchandise: '160.00',
          deliveryCharge: { amount: '0.00', distanceKm: 1.2 },
          discount: '0.00',
          problem: null,
          payable: '165.00',
        },
      ],
    },
  ],
  unfulfillableItems: [],
  pharmacies: [],
  coupon: { code: 'SAVE', problem: null },
  prescription: { required: false, items: [] },
  totals: {
    currency: 'INR',
    merchandise: '160.00',
    delivery: '0.00',
    discount: '0.00',
    taxTotal: '0.00',
    platformFee: '10.00',
    handlingFee: '5.00',
    codFee: '0.00',
    instantFee: '0.00',
    payable: '175.00',
  },
  paymentMethods: [{ type: 'COD', enabled: true, reason: null }],
  deliveryTypes: [
    { type: 'STANDARD', enabled: true, fee: '0.00', reason: null },
    { type: 'INSTANT', enabled: true, fee: '25.00', reason: null },
  ],
  selectionSource: 'recommended',
  notice: null,
  checkoutAllowed: false,
  checkoutBlockers: ['SELECT_PAYMENT_METHOD', 'SELECT_DELIVERY_TYPE'],
  paymentMethod: null,
  deliveryType: null,
  prescriptionUploadId: null,
};

describe('parseCartDetail', () => {
  it('reads a full cart payload', () => {
    expect(parseCartDetail(cartBody)).toMatchObject({
      lines: [{ productId: 'P1', qty: 2, name: 'Moov', image: 'https://cdn.example/moov.png' }],
      stacks: [{ rank: 1, selected: true, estimatedTotal: '165.00' }],
      couponCode: 'SAVE',
      totals: { payable: '175.00', handlingFee: '5.00' },
      checkoutBlockers: ['SELECT_PAYMENT_METHOD', 'SELECT_DELIVERY_TYPE'],
    });
  });

  it('accepts a cart line with a null image', () => {
    expect(
      parseCartDetail({
        ...cartBody,
        lines: [{ ...cartBody.lines[0], image: null }],
      }).lines[0],
    ).toMatchObject({ productId: 'P1', image: null });
  });

  it('rejects a body the cart cannot read', () => {
    expect(() => parseCartDetail({})).toThrow('Cart could not be read');
    expect(() => parseCartDetail(null)).toThrow('Cart could not be read');
    expect(() => parseCartDetail({ ...cartBody, lines: [{}] })).toThrow('Cart could not be read');
    expect(() => parseCartDetail({ ...cartBody, coupon: 'x' })).toThrow('Cart could not be read');
    expect(() => parseCartDetail({ ...cartBody, prescription: null })).toThrow('Cart could not be read');
    expect(() => parseCartDetail({ ...cartBody, totals: null })).toThrow('Cart could not be read');
    expect(() =>
      parseCartDetail({
        ...cartBody,
        stacks: [{ ...cartBody.stacks[0], pharmacies: [{ ...cartBody.stacks[0]!.pharmacies[0], distanceKm: 'x' }] }],
      }),
    ).toThrow('Cart could not be read');
  });

  it('accepts a null coupon and null delivery charge', () => {
    expect(
      parseCartDetail({
        ...cartBody,
        coupon: null,
        stacks: [
          {
            ...cartBody.stacks[0],
            pharmacies: [{ ...cartBody.stacks[0]!.pharmacies[0], deliveryCharge: null, distanceKm: null }],
          },
        ],
      }),
    ).toMatchObject({ couponCode: null, stacks: [{ pharmacies: [{ deliveryAmount: '0.00', distanceKm: null }] }] });
  });

  it('rejects a bad prescription item status', () => {
    expect(() =>
      parseCartDetail({
        ...cartBody,
        prescription: { required: true, items: [{ itemId: '1', status: 1 }] },
      }),
    ).toThrow('Cart could not be read');
  });

  it('rejects non-boolean flags and non-record list items', () => {
    expect(() =>
      parseCartDetail({
        ...cartBody,
        lines: [{ ...cartBody.lines[0], available: 'yes' }],
      }),
    ).toThrow('Cart could not be read');
    expect(() => parseCartDetail({ ...cartBody, lines: [null] })).toThrow('Cart could not be read');
    expect(() => parseCartDetail({ ...cartBody, unfulfillableItems: 'x' })).toThrow(
      'Cart could not be read',
    );
    expect(() =>
      parseCartDetail({
        ...cartBody,
        stacks: [
          {
            ...cartBody.stacks[0],
            pharmacies: [{ ...cartBody.stacks[0]!.pharmacies[0], deliveryCharge: 12 }],
          },
        ],
      }),
    ).toThrow('Cart could not be read');
    expect(
      parseCartDetail({
        ...cartBody,
        selectionSource: undefined,
        notice: undefined,
        paymentMethod: undefined,
        deliveryType: undefined,
        prescriptionUploadId: undefined,
      }),
    ).toMatchObject({ selectionSource: null, notice: null });
  });

  it('keeps emptyCartDetail shape stable', () => {
    expect(emptyCartDetail.lines).toEqual([]);
    expect(emptyCartDetail.totals.payable).toBe('0.00');
  });
});

describe('parsePlacedOrder', () => {
  it('reads a checkout response', () => {
    expect(
      parsePlacedOrder({ id: 'ord-1', status: 'CONFIRMATION_PENDING', payable: '175.00' }),
    ).toEqual({ id: 'ord-1', status: 'CONFIRMATION_PENDING', payable: '175.00' });
  });

  it('rejects a body the order cannot read', () => {
    expect(() => parsePlacedOrder({})).toThrow('Order could not be read');
    expect(() => parsePlacedOrder(null)).toThrow('Order could not be read');
    expect(() => parsePlacedOrder({ id: 1, status: 'x', payable: '1' })).toThrow('Order could not be read');
  });
});
