import { ApiError } from '../../../services/api/problem';
import { createRiderOrdersApi, parseActiveRide } from './orders.api';

const orderId = '00000000-0000-4000-8000-0000000000ab';

function json(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as Response;
}

function asText(body: Uint8Array): string {
  return Array.from(body, (byte) => String.fromCharCode(byte)).join('');
}

describe('createRiderOrdersApi', () => {
  it('reads the first active delivery and skips the rest', async () => {
    const fetchImpl = jest.fn(async () =>
      json(200, {
        orders: [
          null,
          { id: '', status: 'RIDER_ASSIGNED' },
          { id: 1, status: 'RIDER_ASSIGNED' },
          { id: 'assigning', status: 'ASSIGNING_RIDER' },
          {
            id: orderId,
            status: 'RIDER_ASSIGNED',
            pharmacies: [null, { name: 1 }, { name: '  ' }, { name: ' CityCare ' }],
            address: { city: ' HSR ' },
          },
          { id: 'later', status: 'RIDER_ON_THE_WAY' },
        ],
        stats: { orders: 2, active: 1, spentOnDelivered: '0.00' },
      }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    const api = createRiderOrdersApi('http://127.0.0.1:8080/', fetchImpl);
    await expect(api.active('token')).resolves.toEqual({
      orderId,
      status: 'RIDER_ASSIGNED',
      pharmacyName: 'CityCare',
      dropArea: 'HSR',
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe('http://127.0.0.1:8080/api/v1/rider/orders');
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('GET');
    expect(parseActiveRide({ orders: [] })).toBeNull();
    expect(
      parseActiveRide({
        orders: [{ id: 'way', status: 'RIDER_ON_THE_WAY', pharmacies: [], address: { city: 1 } }],
      }),
    ).toEqual({ orderId: 'way', status: 'RIDER_ON_THE_WAY', pharmacyName: '', dropArea: '' });
    expect(
      parseActiveRide({
        orders: [{ id: 'bare', status: 'RIDER_ASSIGNED', pharmacies: 'no', address: null }],
      })?.pharmacyName,
    ).toBe('');
    expect(
      parseActiveRide({
        orders: [{ id: 'here', status: 'RIDER_ARRIVED_PHARMACY', pharmacies: [], address: null }],
      })?.status,
    ).toBe('RIDER_ARRIVED_PHARMACY');
    expect(
      parseActiveRide({
        orders: [{ id: 'door', status: 'RIDER_ARRIVED_CUSTOMER', pharmacies: [], address: null }],
      })?.status,
    ).toBe('RIDER_ARRIVED_CUSTOMER');
  });

  it('reads an order and marks arrival at the pharmacy', async () => {
    const body = {
      id: orderId,
      status: 'RIDER_ASSIGNED',
      deliveryType: 'INSTANT',
      paymentMethod: 'COD',
      payable: '486.00',
      lines: [{ qty: 3, requiresPrescription: true }],
      pharmacies: [
        {
          name: 'HealthFirst Chemist',
          phone: '+919800011122',
          address: '16th Main',
          city: 'Bengaluru',
          latitude: 12.91,
          longitude: 77.61,
        },
      ],
    };
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(json(200, body))
      .mockResolvedValueOnce(json(200, { ...body, status: 'RIDER_ARRIVED_PHARMACY' }))
      .mockResolvedValueOnce(json(200, { ...body, status: 'RIDER_ON_THE_WAY' }))
      .mockResolvedValueOnce(json(200, { ...body, status: 'RIDER_ARRIVED_CUSTOMER' }))
      .mockResolvedValueOnce(json(200, { saved: true }))
      .mockResolvedValueOnce(json(200, { saved: true }))
      .mockResolvedValueOnce(json(200, { ...body, status: 'DELIVERED' }))
      .mockResolvedValueOnce(json(200, { ...body, status: 'DELIVERED' }))
      .mockResolvedValueOnce(json(200, { ...body, status: 'RIDER_ARRIVED_CUSTOMER' }));
    const api = createRiderOrdersApi('http://127.0.0.1:8080', fetchImpl);
    await expect(api.read('token', orderId)).resolves.toMatchObject({
      orderId,
      status: 'RIDER_ASSIGNED',
      pharmacy: { name: 'HealthFirst Chemist' },
    });
    await expect(api.arrive('token', 'a b')).resolves.toMatchObject({
      status: 'RIDER_ARRIVED_PHARMACY',
    });
    await expect(api.onTheWay('token', orderId)).resolves.toMatchObject({
      status: 'RIDER_ON_THE_WAY',
    });
    await expect(api.arriveCustomer('token', orderId)).resolves.toMatchObject({
      status: 'RIDER_ARRIVED_CUSTOMER',
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(
      `http://127.0.0.1:8080/api/v1/rider/orders/${orderId}`,
    );
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('GET');
    expect(String(fetchImpl.mock.calls[1]?.[0])).toContain('/arrived');
    expect(fetchImpl.mock.calls[1]?.[1]?.method).toBe('POST');
    expect(String(fetchImpl.mock.calls[1]?.[0])).toContain('a%20b');
    expect(String(fetchImpl.mock.calls[2]?.[0])).toContain('/on-the-way');
    expect(fetchImpl.mock.calls[2]?.[1]?.method).toBe('POST');
    expect(String(fetchImpl.mock.calls[3]?.[0])).toContain('/arrived-customer');
    expect(fetchImpl.mock.calls[3]?.[1]?.method).toBe('POST');
    await expect(api.parcelPhoto('token', orderId, 'AQID')).resolves.toBeUndefined();
    expect(String(fetchImpl.mock.calls[4]?.[0])).toContain('/parcel-photo');
    expect(fetchImpl.mock.calls[4]?.[1]?.method).toBe('POST');
    const headers = fetchImpl.mock.calls[4]?.[1]?.headers as Record<string, string>;
    expect(headers['Content-Type']).toBe('multipart/form-data; boundary=medmateparcel');
    const jpeg = asText(fetchImpl.mock.calls[4]?.[1]?.body as Uint8Array);
    expect(jpeg).toContain('name="photo"');
    expect(jpeg).toContain('filename="parcel.jpg"');
    expect(jpeg).toContain(String.fromCharCode(1, 2, 3));
    await expect(api.parcelPhoto('token', orderId, 'AQI')).resolves.toBeUndefined();
    expect(asText(fetchImpl.mock.calls[5]?.[1]?.body as Uint8Array)).toContain(
      String.fromCharCode(1, 2),
    );
    await expect(api.parcelPhoto('token', orderId, ' \n ')).rejects.toBeInstanceOf(ApiError);
    await expect(api.parcelPhoto('token', orderId, '####')).rejects.toMatchObject({
      detail: 'Photo is required',
    });
    await expect(
      api.deliver('token', orderId, '4821', { receiver: 'customer', receiverName: null }),
    ).resolves.toMatchObject({
      status: 'DELIVERED',
    });
    expect(String(fetchImpl.mock.calls[6]?.[0])).toContain('/deliver');
    expect(fetchImpl.mock.calls[6]?.[1]?.method).toBe('POST');
    expect(JSON.parse(String(fetchImpl.mock.calls[6]?.[1]?.body))).toEqual({
      otp: '4821',
      receiver: 'customer',
    });
    await expect(
      api.deliver('token', orderId, '4821', { receiver: 'family', receiverName: 'Ravi Kumar' }),
    ).resolves.toMatchObject({
      status: 'DELIVERED',
    });
    expect(JSON.parse(String(fetchImpl.mock.calls[7]?.[1]?.body))).toEqual({
      otp: '4821',
      receiver: 'family',
      receiverName: 'Ravi Kumar',
    });
    await expect(api.verifyOtp('token', orderId, '0042')).resolves.toBeUndefined();
    expect(String(fetchImpl.mock.calls[8]?.[0])).toContain('/delivery-otp');
    expect(fetchImpl.mock.calls[8]?.[1]?.method).toBe('POST');
    expect(JSON.parse(String(fetchImpl.mock.calls[8]?.[1]?.body))).toEqual({ otp: '0042' });
    expect(fetchImpl).toHaveBeenCalledTimes(9);
    fetchImpl.mockResolvedValueOnce(
      json(200, { status: 'PENDING', qrcode: 'data:image/png;base64,abc' }),
    );
    await expect(api.collect('token', orderId)).resolves.toEqual({
      status: 'PENDING',
      qrcode: 'data:image/png;base64,abc',
    });
    expect(String(fetchImpl.mock.calls[9]?.[0])).toContain('/payment');
    expect(fetchImpl.mock.calls[9]?.[1]?.method).toBe('POST');
    fetchImpl.mockResolvedValueOnce(json(200, { status: 'PAID', qrcode: null }));
    await expect(api.collect('token', orderId)).resolves.toEqual({ status: 'PAID', qrcode: null });
    fetchImpl.mockResolvedValueOnce(json(200, { status: 'NOPE' }));
    await expect(api.collect('token', orderId)).rejects.toMatchObject({
      detail: 'Payment was not accepted',
    });
  });

  it('rejects a refused or unusable list', async () => {
    const refused = jest.fn(async () => json(401, { title: 'Unauthorized', detail: 'Sign in' }));
    const api = createRiderOrdersApi('http://127.0.0.1:8080', refused as unknown as typeof fetch);
    await expect(api.active('token')).rejects.toMatchObject({ detail: 'Sign in' });
    expect(() => parseActiveRide(null)).toThrow('Orders were not accepted');
    expect(() => parseActiveRide({})).toThrow('Orders were not accepted');
    expect(() => parseActiveRide({ orders: null })).toThrow('Orders were not accepted');
  });
});
