import { ApiError } from '../../../../services/api/problem';
import {
  arrivalConfirmed,
  arrivalOffset,
  arrivalTravel,
  collectLabel,
  deliveryKind,
  mapsDestinationUrl,
  openTripLink,
  emptyDrop,
  parcelLine,
  parsePharmacyTrip,
  pharmacistCode,
  pharmacyMark,
  pharmacyTel,
  tripReference,
  tripStepIndex,
  tripStepLabel,
  type TripPharmacy,
} from './trip';

const pharmacy: TripPharmacy = {
  name: 'HealthFirst Chemist',
  phone: '+91 98000 11122',
  address: '16th Main, Bengaluru',
  latitude: 12.91,
  longitude: 77.61,
};

const order = {
  id: '00000000-0000-4000-8000-0000000000ab',
  status: 'RIDER_ASSIGNED',
  deliveryType: 'INSTANT',
  paymentMethod: 'COD',
  payable: '486.00',
  lines: [
    { qty: 1, requiresPrescription: false },
    { qty: 2, requiresPrescription: true },
  ],
  pharmacies: [
    {
      name: ' HealthFirst Chemist ',
      phone: ' +919800011122 ',
      address: '16th Main',
      city: 'Bengaluru',
      latitude: 12.91,
      longitude: 77.61,
    },
  ],
};

describe('pharmacy trip', () => {
  it('names each step and the handoff shown to the pharmacist', () => {
    expect(tripStepIndex('RIDER_ASSIGNED')).toBe(0);
    expect(tripStepIndex('RIDER_ARRIVED_PHARMACY')).toBe(1);
    expect(tripStepIndex('RIDER_ON_THE_WAY')).toBe(2);
    expect(tripStepIndex('RIDER_ARRIVED_CUSTOMER')).toBe(3);
    expect(tripStepIndex('DELIVERED')).toBe(3);
    expect(tripStepIndex('OTHER')).toBe(0);
    expect(tripStepLabel(0)).toBe('Step 1 of 4, Go to pharmacy');
    expect(tripStepLabel(9)).toBe('Step 10 of 4, Go to pharmacy');
    expect(tripReference(order.id)).toBe('MM-0000AB');
    expect(tripReference('ab')).toBe('MM-AB');
    expect(tripReference('')).toBe('MM-ORDER');
    expect(pharmacistCode(order.id)).toBe('#0000AB');
    expect(pharmacistCode('')).toBe('#ORDER');
    expect(arrivalTravel(360)).toBe(298);
    expect(arrivalTravel(40)).toBe(0);
    expect(arrivalTravel(0)).toBe(0);
    expect(arrivalTravel(Number.NaN)).toBe(0);
    expect(arrivalOffset(Number.NaN, 0, 298)).toBe(0);
    expect(arrivalOffset(10, Number.NaN, 298)).toBe(0);
    expect(arrivalOffset(10, 0, 0)).toBe(0);
    expect(arrivalOffset(-4, 0, 298)).toBe(0);
    expect(arrivalOffset(400, 0, 298)).toBe(298);
    expect(arrivalOffset(40, 0, 298)).toBe(40);
    expect(arrivalConfirmed(239, 298)).toBe(true);
    expect(arrivalConfirmed(200, 298)).toBe(false);
    expect(arrivalConfirmed(0, 0)).toBe(false);
    expect(deliveryKind('INSTANT')).toBe('Express');
    expect(deliveryKind('STANDARD')).toBe('Standard');
    expect(deliveryKind('SLOT')).toBe('SLOT');
    expect(pharmacyMark('HealthFirst Chemist')).toBe('HF');
    expect(pharmacyMark('City')).toBe('CI');
    expect(pharmacyMark('A')).toBe('A');
    expect(pharmacyMark('  ')).toBe('MM');
    expect(collectLabel('486.00')).toBe('COLLECT ₹486');
    expect(collectLabel('486.5')).toBe('COLLECT ₹486.50');
    expect(collectLabel('later')).toBe('COLLECT ₹later');
    expect(parcelLine(1, 1)).toBe('1 parcel · 1 item');
    expect(parcelLine(2, 3)).toBe('2 parcels · 3 items');
  });

  it('calls the pharmacy and opens Google Maps on the destination', async () => {
    expect(pharmacyTel(null)).toBeNull();
    expect(pharmacyTel('123')).toBeNull();
    expect(pharmacyTel('1234567890123456')).toBeNull();
    expect(pharmacyTel('+91 98000 11122')).toBe('tel:%2B919800011122');
    expect(pharmacyTel('9800011122')).toBe('tel:%2B9800011122');
    expect(mapsDestinationUrl(pharmacy)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=12.91,77.61',
    );
    expect(mapsDestinationUrl({ ...pharmacy, latitude: null, longitude: null })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=HealthFirst%20Chemist%2C%2016th%20Main%2C%20Bengaluru',
    );
    expect(
      mapsDestinationUrl({ ...pharmacy, name: '', address: '', latitude: null, longitude: null }),
    ).toBeNull();
    const open = jest.fn(async () => undefined);
    await expect(openTripLink(null, open)).resolves.toBeNull();
    await expect(openTripLink('tel:%2B919800011122', open)).resolves.toBeNull();
    expect(open).toHaveBeenCalledWith('tel:%2B919800011122');
    await expect(
      openTripLink('https://maps', async () => Promise.reject(new Error('blocked'))),
    ).resolves.toBe('blocked');
    await expect(openTripLink('https://maps', async () => Promise.reject('no'))).resolves.toBe(
      'Something went wrong',
    );
  });

  it('reads the pharmacy stop from an order', () => {
    expect(parsePharmacyTrip(order)).toMatchObject({
      orderId: order.id,
      itemCount: 3,
      parcelCount: 1,
      requiresPrescription: true,
      pharmacy: {
        name: 'HealthFirst Chemist',
        phone: '+919800011122',
        address: '16th Main, Bengaluru',
        latitude: 12.91,
        longitude: 77.61,
      },
      drop: emptyDrop,
    });
    expect(
      parsePharmacyTrip({
        ...order,
        deliveryInstructions: ' Ring the bell twice. ',
        customer: { displayName: ' Other ', phone: ' +911111111111 ' },
        address: {
          line1: ' #42 ',
          line2: '2nd Cross',
          city: 'BTM',
          pincode: '560076',
          landmark: ' Opp. Ganesha temple ',
          receiverName: ' Lakshmi R. ',
          receiverPhone: ' +919800011122 ',
          latitude: 12.95,
          longitude: 77.62,
        },
      }).drop,
    ).toEqual({
      name: 'Lakshmi R.',
      phone: '+919800011122',
      address: '#42, 2nd Cross, BTM, 560076',
      landmark: 'Opp. Ganesha temple',
      note: 'Ring the bell twice.',
      latitude: 12.95,
      longitude: 77.62,
    });
    expect(
      parsePharmacyTrip({
        ...order,
        deliveryInstructions: '   ',
        customer: { displayName: 'Lakshmi R.', phone: '+919800011122' },
        address: { receiverName: ' ', receiverPhone: 1, landmark: 2, line1: 3 },
      }).drop,
    ).toEqual({
      ...emptyDrop,
      name: 'Lakshmi R.',
      phone: '+919800011122',
    });
    expect(parsePharmacyTrip({ ...order, lines: [], pharmacies: [null] }).pharmacy.name).toBe('');
    expect(
      parsePharmacyTrip({
        ...order,
        pharmacies: [
          { name: 1, phone: ' ', address: '  ', city: 'BTM', latitude: null, longitude: null },
        ],
      }).pharmacy,
    ).toEqual({ name: '', phone: null, address: 'BTM', latitude: null, longitude: null });
    expect(() => parsePharmacyTrip(null)).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, id: '' })).toThrow('Order was not accepted');
    expect(() => parsePharmacyTrip({ ...order, status: 1 })).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, deliveryType: 1 })).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, payable: 1 })).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, lines: null })).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, lines: [null] })).toThrow(ApiError);
    expect(() =>
      parsePharmacyTrip({ ...order, lines: [{ qty: 1.5, requiresPrescription: true }] }),
    ).toThrow(ApiError);
    expect(() =>
      parsePharmacyTrip({ ...order, lines: [{ qty: 1, requiresPrescription: 'yes' }] }),
    ).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, pharmacies: 'no' })).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, pharmacies: ['no'] })).toThrow(ApiError);
    expect(() =>
      parsePharmacyTrip({ ...order, pharmacies: [{ latitude: 12, longitude: null }] }),
    ).toThrow(ApiError);
    expect(() =>
      parsePharmacyTrip({ ...order, pharmacies: [{ latitude: 91, longitude: 77 }] }),
    ).toThrow(ApiError);
    expect(() =>
      parsePharmacyTrip({ ...order, pharmacies: [{ latitude: 12, longitude: '77' }] }),
    ).toThrow(ApiError);
    expect(
      parsePharmacyTrip({ ...order, customer: { displayName: ' ', phone: ' ' } }).drop,
    ).toEqual(emptyDrop);
    expect(() => parsePharmacyTrip({ ...order, address: 'home' })).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, customer: 'home' })).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, deliveryInstructions: 1 })).toThrow(ApiError);
    expect(() =>
      parsePharmacyTrip({ ...order, address: { latitude: 12.9, longitude: null } }),
    ).toThrow(ApiError);
    expect(() => parsePharmacyTrip({ ...order, address: { latitude: 91, longitude: 77 } })).toThrow(
      ApiError,
    );
  });
});
