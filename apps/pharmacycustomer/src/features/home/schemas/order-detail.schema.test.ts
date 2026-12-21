import { parseCustomerOrder, parseOrderList, parsePlacedOrder } from './order-detail.schema';

const orderBody = {
  id: 'ord-1',
  status: 'CONFIRMATION_PENDING',
  statusNote: null,
  paymentMethod: 'COD',
  deliveryType: 'STANDARD',
  couponCode: null,
  prescriptionUploadId: 'rx-1',
  lines: [
    {
      pharmacyId: 'ph-1',
      productId: 'P1',
      name: 'Crocin',
      image: 'https://img/p1.png',
      qty: 1,
      unitPrice: '90.00',
      lineTotal: '90.00',
      requiresPrescription: true,
    },
  ],
  pharmacies: [
    {
      pharmacyId: 'ph-1',
      name: 'HealthFirst',
      distanceKm: 1.2,
      drugLicenceNo: 'DL-1',
      pharmacistName: 'Meena',
      merchandise: '90.00',
      delivery: '0.00',
      discount: '0.00',
      payable: '95.00',
    },
  ],
  address: {
    label: 'home',
    line1: 'Flat 302',
    line2: 'Jayanagar',
    landmark: null,
    city: 'Bengaluru',
    pincode: '560041',
    receiverName: 'Priya',
    receiverPhone: '9845012345',
  },
  deliveryInstructions: 'Leave with security',
  eta: { distanceKm: 1.2, minutesLow: 20, minutesHigh: 35 },
  reward: { earned: 15, walletBalance: 15 },
  currency: 'INR',
  merchandise: '90.00',
  delivery: '0.00',
  discount: '0.00',
  taxTotal: '0.00',
  platformFee: '0.00',
  handlingFee: '5.00',
  codFee: '0.00',
  instantFee: '0.00',
  payable: '95.00',
  createdAt: '2026-10-30T10:42:00Z',
  updatedAt: '2026-10-30T10:42:00Z',
  events: [{ status: 'CONFIRMATION_PENDING', occurredAt: '2026-10-30T10:42:00Z' }],
  payment: null,
};

describe('parseCustomerOrder', () => {
  it('reads a full order payload', () => {
    expect(parseCustomerOrder(orderBody)).toMatchObject({
      id: 'ord-1',
      payable: '95.00',
      eta: { minutesLow: 20, minutesHigh: 35 },
      reward: { earned: 15 },
      address: { line1: 'Flat 302' },
      lines: [{ productId: 'P1', image: 'https://img/p1.png' }],
      payment: null,
    });
    expect(parsePlacedOrder(orderBody).id).toBe('ord-1');
    expect(parsePlacedOrder(orderBody).checkoutOrderIds).toEqual([]);
    expect(parseCustomerOrder(orderBody).rider).toBeNull();
    expect(parseCustomerOrder(orderBody).deliveryOtp).toBeNull();
    expect(parseCustomerOrder({ ...orderBody, deliveryOtp: '4821' }).deliveryOtp).toBe('4821');
    expect(parseCustomerOrder(orderBody).pharmacies[0]).toMatchObject({
      phone: null,
      address: null,
      city: null,
      latitude: null,
      longitude: null,
    });
    expect(parseCustomerOrder(orderBody).address).toMatchObject({
      latitude: null,
      longitude: null,
    });
  });

  it('reads the rider and the pharmacy place', () => {
    expect(
      parseCustomerOrder({
        ...orderBody,
        rider: { phone: '919800000001', displayName: 'Rae' },
        pharmacies: [
          {
            ...orderBody.pharmacies[0],
            phone: '918012345678',
            address: '7th Cross',
            city: 'Bengaluru',
            latitude: 12.93,
            longitude: 77.58,
          },
        ],
        address: { ...orderBody.address, latitude: 12.97, longitude: 77.59 },
      }),
    ).toMatchObject({
      rider: { phone: '919800000001', displayName: 'Rae' },
      pharmacies: [{ phone: '918012345678', latitude: 12.93 }],
      address: { latitude: 12.97 },
    });
    expect(() => parseCustomerOrder({ ...orderBody, rider: 'Rae' })).toThrow(
      'Order could not be read',
    );
    expect(() =>
      parseCustomerOrder({
        ...orderBody,
        pharmacies: [{ ...orderBody.pharmacies[0], latitude: 'south' }],
      }),
    ).toThrow('Order could not be read');
  });

  it('keeps every order from the same payment', () => {
    expect(
      parseCustomerOrder({ ...orderBody, checkoutOrderIds: ['ord-1', 'ord-2'] }).checkoutOrderIds,
    ).toEqual(['ord-1', 'ord-2']);
    expect(() => parseCustomerOrder({ ...orderBody, checkoutOrderIds: 'ord-1' })).toThrow(
      'Order could not be read',
    );
  });

  it('reads a Cashfree payment session on checkout', () => {
    expect(
      parseCustomerOrder({
        ...orderBody,
        status: 'PAYMENT_PENDING',
        paymentMethod: 'UPI',
        payment: {
          provider: 'cashfree',
          status: 'PENDING',
          environment: 'sandbox',
          orderId: 'ord-1',
          sessionId: 'session-1',
        },
      }),
    ).toMatchObject({
      status: 'PAYMENT_PENDING',
      payment: {
        provider: 'cashfree',
        status: 'PENDING',
        environment: 'sandbox',
        orderId: 'ord-1',
        sessionId: 'session-1',
      },
    });
  });

  it('rejects a payment with a bad environment', () => {
    expect(() =>
      parseCustomerOrder({
        ...orderBody,
        payment: {
          provider: 'cashfree',
          status: 'PENDING',
          environment: 'test',
          orderId: 'ord-1',
          sessionId: 'session-1',
        },
      }),
    ).toThrow('Order could not be read');
    expect(() => parseCustomerOrder({ ...orderBody, payment: [] })).toThrow(
      'Order could not be read',
    );
  });

  it('keeps the new server names and the checkout list', () => {
    const { delivery: _delivery, ...rest } = orderBody;
    const current = {
      ...rest,
      deliveryFee: '20.00',
      extraFee: '5.00',
      walletSpent: 15,
      paymentStatus: 'PAID',
      deliveryOtpMatched: true,
      customer: { accountId: 'acc-1', phone: '9845012345', displayName: 'Priya' },
      prescriptionFileName: 'rx.jpg',
      prescriptionContentType: 'image/jpeg',
      handedTo: 'customer',
      handedToName: 'Priya',
      pharmacies: [
        {
          orderId: 'ord-1',
          pharmacyId: 'ph-1',
          name: 'HealthFirst',
          merchandise: '90.00',
          discount: '0.00',
          platformFee: '0.00',
          extraFee: '5.00',
          walletSpent: 15,
          payable: '95.00',
          deliveryFee: '1.00',
        },
      ],
      lines: [{ ...orderBody.lines[0], id: 'line-1', orderId: 'ord-1' }],
      payment: { provider: 'cashfree', status: 'PAID', orderId: 'cf-1', sessionId: 'sess-1' },
    };
    const parsed = parseCustomerOrder(current);
    expect(parsed.delivery).toBe('20.00');
    expect(parsed.deliveryFee).toBe('20.00');
    expect(parsed.extraFee).toBe('5.00');
    expect(parsed.walletSpent).toBe(15);
    expect(parsed.customer).toEqual({
      accountId: 'acc-1',
      phone: '9845012345',
      displayName: 'Priya',
    });
    expect(parsed.prescriptionFileName).toBe('rx.jpg');
    expect(parsed.handedToName).toBe('Priya');
    expect(parsed.pharmacies[0]).toMatchObject({ extraFee: '5.00', delivery: '1.00' });
    expect(parsed.lines[0]).toMatchObject({ id: 'line-1', orderId: 'ord-1' });
    expect(parsed.payment).toMatchObject({ environment: null, sessionId: 'sess-1' });
    expect(parsePlacedOrder({ orders: [current] }).id).toBe('ord-1');
    expect(() => parsePlacedOrder({ orders: [] })).toThrow('Order could not be read');
    expect(
      parseCustomerOrder({
        ...orderBody,
        pharmacies: [{ ...orderBody.pharmacies[0], delivery: undefined }],
      }).pharmacies[0]?.delivery,
    ).toBe('0.00');
    expect(() => parseCustomerOrder({ ...orderBody, customer: 'Priya' })).toThrow(
      'Order could not be read',
    );
    expect(() => parseCustomerOrder({ ...orderBody, delivery: 1 })).toThrow(
      'Order could not be read',
    );
  });

  it('allows null address and empty eta/reward', () => {
    expect(
      parseCustomerOrder({
        ...orderBody,
        address: null,
        deliveryInstructions: null,
        eta: null,
        reward: null,
        pharmacies: [{ ...orderBody.pharmacies[0], name: null, distanceKm: null }],
      }),
    ).toMatchObject({
      address: null,
      eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
      reward: { earned: 0, walletBalance: 0 },
    });
  });

  it('rejects a body the order cannot read', () => {
    expect(() => parseCustomerOrder({})).toThrow('Order could not be read');
    expect(() => parseCustomerOrder(null)).toThrow('Order could not be read');
    expect(() => parseCustomerOrder({ id: 1 })).toThrow('Order could not be read');
    expect(() =>
      parseCustomerOrder({
        ...orderBody,
        lines: [{ ...orderBody.lines[0], requiresPrescription: 'yes' }],
      }),
    ).toThrow('Order could not be read');
    expect(() =>
      parseCustomerOrder({ ...orderBody, lines: [{ ...orderBody.lines[0], qty: Number.NaN }] }),
    ).toThrow('Order could not be read');
    expect(() =>
      parseCustomerOrder({
        ...orderBody,
        pharmacies: [{ ...orderBody.pharmacies[0], distanceKm: Number.POSITIVE_INFINITY }],
      }),
    ).toThrow('Order could not be read');
    expect(() => parseCustomerOrder({ ...orderBody, lines: [null] })).toThrow(
      'Order could not be read',
    );
    expect(() =>
      parseCustomerOrder({
        ...orderBody,
        events: [{ status: 'CONFIRMATION_PENDING', occurredAt: 1 }],
        payment: null,
      }),
    ).toThrow('Order could not be read');
    expect(() => parseCustomerOrder({ ...orderBody, deliveryOtp: 4821 })).toThrow(
      'Order could not be read',
    );
    expect(() => parseCustomerOrder({ ...orderBody, address: [] })).toThrow(
      'Order could not be read',
    );
    expect(() => parseCustomerOrder({ ...orderBody, eta: [] })).toThrow('Order could not be read');
    expect(() => parseCustomerOrder({ ...orderBody, reward: [] })).toThrow(
      'Order could not be read',
    );
  });

  it('reads an order list payload', () => {
    expect(
      parseOrderList({
        orders: [orderBody],
        stats: { orders: 1, active: 1, spentOnDelivered: '0.00' },
      }),
    ).toEqual({
      orders: [expect.objectContaining({ id: 'ord-1', statusNote: null })],
      stats: { orders: 1, active: 1, spentOnDelivered: '0.00' },
    });
    expect(
      parseOrderList({
        orders: [],
        stats: { orders: 0, active: 0, spentOnDelivered: '0.00' },
      }),
    ).toEqual({
      orders: [],
      stats: { orders: 0, active: 0, spentOnDelivered: '0.00' },
    });
    expect(() => parseOrderList({})).toThrow('Order could not be read');
    expect(() => parseOrderList(null)).toThrow('Order could not be read');
    expect(() => parseOrderList({ orders: [] })).toThrow('Order could not be read');
  });
});
