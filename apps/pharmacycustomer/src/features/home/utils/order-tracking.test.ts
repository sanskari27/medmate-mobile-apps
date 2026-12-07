import type { CustomerOrder } from '../types/order-detail';
import {
  copyOrderNumber,
  displayPhone,
  formatTrackClock,
  loadClipboard,
  stageVisual,
  storeMapUrl,
  telUrl,
  trackAddress,
  trackIsLate,
  trackMinutes,
  trackRegion,
  shownTrackStatus,
  trackStage,
  trackingPresentation,
  type TrackPin,
} from './order-tracking';

const created = '2026-10-30T10:42:00Z';

function order(patch: Partial<CustomerOrder> = {}): CustomerOrder {
  return {
    id: 'ord-42',
    status: 'CONFIRMATION_PENDING',
    statusNote: null,
    paymentMethod: 'COD',
    deliveryType: 'STANDARD',
    couponCode: null,
    prescriptionUploadId: null,
    lines: [
      {
        pharmacyId: 'ph-1',
        productId: 'P1',
        name: 'Moov',
        image: null,
        qty: 2,
        unitPrice: '76.00',
        lineTotal: '152.00',
        requiresPrescription: false,
      },
    ],
    pharmacies: [
      {
        pharmacyId: 'ph-1',
        name: 'HealthFirst Chemist',
        distanceKm: 1.2,
        drugLicenceNo: 'KA-1',
        pharmacistName: 'Meena Rao',
        merchandise: '152.00',
        delivery: '0.00',
        discount: '0.00',
        payable: '152.00',
        phone: '918012345678',
        address: '7th Cross',
        city: 'Bengaluru',
        latitude: 12.93,
        longitude: 77.58,
      },
    ],
    address: {
      label: 'home',
      line1: 'Flat 302',
      line2: '',
      landmark: null,
      city: 'Bengaluru',
      pincode: '560041',
      receiverName: 'Priya',
      receiverPhone: '9845012345',
      latitude: 12.97,
      longitude: 77.6,
    },
    deliveryInstructions: null,
    eta: { distanceKm: 1.2, minutesLow: 32, minutesHigh: 47 },
    reward: { earned: 0, walletBalance: 0 },
    currency: 'INR',
    merchandise: '152.00',
    delivery: '0.00',
    discount: '0.00',
    taxTotal: '0.00',
    platformFee: '0.00',
    handlingFee: '0.00',
    codFee: '0.00',
    instantFee: '0.00',
    payable: '274.00',
    createdAt: created,
    updatedAt: '2026-10-30T11:00:00Z',
    events: [{ status: 'CONFIRMATION_PENDING', occurredAt: created }],
    payment: null,
    ...patch,
  };
}

describe('order tracking view', () => {
  it('maps each status onto a step and only cancels the first two', () => {
    expect(trackStage('PRESCRIPTION_PENDING')).toBe('placed');
    expect(trackStage('CONFIRMATION_PENDING')).toBe('placed');
    expect(trackStage('ASSIGNING_RIDER')).toBe('placed');
    expect(trackStage('RIDER_ASSIGNED')).toBe('packing');
    expect(trackStage('RIDER_ARRIVED_PHARMACY')).toBe('packing');
    expect(trackStage('RIDER_ON_THE_WAY')).toBe('way');
    expect(trackStage('RIDER_ARRIVED_CUSTOMER')).toBe('way');
    expect(trackStage('DELIVERED')).toBe('delivered');
    expect(trackStage('CANCELLED')).toBe('cancelled');
    expect(trackStage('OTHER')).toBe('placed');
    expect(stageVisual('cancelled', 'placed')).toBe('upcoming');
    expect(stageVisual('way', 'placed')).toBe('done');
    expect(stageVisual('way', 'way')).toBe('current');
    expect(stageVisual('way', 'delivered')).toBe('upcoming');
    expect(stageVisual('placed', 'packing')).toBe('upcoming');
    expect(shownTrackStatus('DELIVERED', 'CONFIRMATION_PENDING', null)).toBe('DELIVERED');
    expect(shownTrackStatus('CONFIRMATION_PENDING', 'RIDER_ASSIGNED', null)).toBe('RIDER_ASSIGNED');
    expect(shownTrackStatus('CONFIRMATION_PENDING', 'CONFIRMATION_PENDING', null)).toBe(
      'CONFIRMATION_PENDING',
    );
    expect(shownTrackStatus('CONFIRMATION_PENDING', null, null)).toBe('CONFIRMATION_PENDING');
    expect(shownTrackStatus('RIDER_ON_THE_WAY', 'DELIVERED', null)).toBe('DELIVERED');
    expect(shownTrackStatus('RIDER_ON_THE_WAY', 'CANCELLED', 'expired')).toBe('CANCELLED');
    expect(shownTrackStatus('ASSIGNING_RIDER', 'PRESCRIPTION_PENDING', null)).toBe(
      'ASSIGNING_RIDER',
    );
    expect(shownTrackStatus('CONFIRMATION_PENDING', 'RIDER_ON_THE_WAY', 'delivered')).toBe(
      'DELIVERED',
    );
    expect(shownTrackStatus('RIDER_ON_THE_WAY', null, 'cancelled')).toBe('CANCELLED');
    expect(shownTrackStatus('OTHER', 'RIDER_ASSIGNED', null)).toBe('RIDER_ASSIGNED');
  });

  it('formats phones, clocks, addresses, and the map', () => {
    expect(displayPhone(null)).toBeNull();
    expect(displayPhone('  ')).toBeNull();
    expect(displayPhone('123')).toBe('123');
    expect(displayPhone('9845012345')).toBe('+91 98450 12345');
    expect(displayPhone('919845012345')).toBe('+91 98450 12345');
    expect(telUrl(null)).toBeNull();
    expect(telUrl('123')).toBeNull();
    expect(telUrl('9845012345')).toBe('tel:+919845012345');
    expect(telUrl('919845012345')).toBe('tel:+919845012345');
    expect(formatTrackClock(null)).toBe('');
    expect(formatTrackClock('nope')).toBe('');
    expect(formatTrackClock(created)).toContain(':');
    expect(trackAddress(null)).toBeNull();
    expect(
      trackAddress({
        label: 'home',
        line1: ' ',
        line2: '',
        landmark: null,
        city: '',
        pincode: '',
        receiverName: '',
        receiverPhone: '',
      }),
    ).toBeNull();
    expect(trackAddress(order().address)).toContain('Flat 302');
    expect(storeMapUrl(null)).toBeNull();
    expect(storeMapUrl(order().pharmacies[0]!)).toContain('12.93,77.58');
    expect(storeMapUrl({ ...order().pharmacies[0]!, latitude: null, longitude: null })).toContain(
      encodeURIComponent('7th Cross, Bengaluru, HealthFirst Chemist'),
    );
    expect(
      storeMapUrl({
        ...order().pharmacies[0]!,
        latitude: null,
        longitude: null,
        address: null,
        city: ' ',
        name: '',
      }),
    ).toBeNull();
    expect(trackRegion([])).toMatchObject({ latitude: 12.9716 });
    const one: TrackPin = { kind: 'home', latitude: 1, longitude: 2, label: 'Home' };
    expect(trackRegion([one])).toMatchObject({ latitude: 1, longitude: 2, latitudeDelta: 0.004 });
    expect(
      trackRegion([one, { kind: 'pharmacy', latitude: 1, longitude: 2, label: 'HF' }])
        .latitudeDelta,
    ).toBe(0.004);
    expect(
      trackRegion([one, { kind: 'pharmacy', latitude: 3, longitude: 6, label: 'HF' }]),
    ).toMatchObject({ latitude: 2, longitude: 4 });
    const rider: TrackPin = { kind: 'rider', latitude: 12.9722, longitude: 77.5952, label: '' };
    const home: TrackPin = { kind: 'home', latitude: 12.9716, longitude: 77.5946, label: 'Home' };
    const near = trackRegion([
      { kind: 'pharmacy', latitude: 13.1, longitude: 77.8, label: 'HF' },
      rider,
      home,
    ]);
    expect(near.latitude).toBeCloseTo((rider.latitude + home.latitude) / 2);
    expect(near.longitude).toBeCloseTo((rider.longitude + home.longitude) / 2);
    expect(near.latitudeDelta).toBe(0.004);
    expect(near.longitudeDelta).toBe(0.004);
    const apart = trackRegion([
      home,
      { kind: 'rider', latitude: home.latitude + 0.0045, longitude: home.longitude, label: '' },
    ]);
    expect(apart.latitudeDelta).toBeCloseTo(0.009);
    expect(apart.longitudeDelta).toBe(0.004);
    expect(
      trackRegion([
        { kind: 'rider', latitude: 1, longitude: 2, label: '' },
        { kind: 'pharmacy', latitude: 1.05, longitude: 2.05, label: 'HF' },
      ]).latitude,
    ).toBeCloseTo(1.025);
  });

  it('knows when the rider is late and how many minutes are left', () => {
    const start = Date.parse(created);
    const way = order({ status: 'RIDER_ON_THE_WAY' });
    expect(trackIsLate(order(), start + 60_000)).toBe(false);
    expect(
      trackIsLate(
        order({ status: 'RIDER_ON_THE_WAY', eta: { ...way.eta, minutesHigh: null } }),
        start,
      ),
    ).toBe(false);
    expect(
      trackIsLate(
        order({ status: 'RIDER_ON_THE_WAY', eta: { ...way.eta, minutesHigh: -1 } }),
        start,
      ),
    ).toBe(false);
    expect(trackIsLate(order({ status: 'RIDER_ON_THE_WAY', createdAt: 'nope' }), start)).toBe(
      false,
    );
    expect(trackIsLate(way, start + 46 * 60_000)).toBe(false);
    expect(trackIsLate(way, start + 47 * 60_000)).toBe(true);
    expect(trackMinutes(order(), 30, false)).toBeNull();
    expect(trackMinutes(way, 30, true)).toBeNull();
    expect(trackMinutes(way, 90, false)).toBe(2);
    expect(trackMinutes(way, 0, false)).toBe(1);
    expect(trackMinutes(way, -1, false)).toBe(40);
    expect(
      trackMinutes(
        order({
          status: 'RIDER_ON_THE_WAY',
          eta: { ...way.eta, minutesLow: 8, minutesHigh: null },
        }),
        null,
        false,
      ),
    ).toBe(8);
    expect(
      trackMinutes(
        order({
          status: 'RIDER_ON_THE_WAY',
          eta: { ...way.eta, minutesLow: null, minutesHigh: 9 },
        }),
        null,
        false,
      ),
    ).toBe(9);
    expect(
      trackMinutes(
        order({
          status: 'RIDER_ON_THE_WAY',
          eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
        }),
        null,
        false,
      ),
    ).toBeNull();
    expect(
      trackMinutes(
        order({
          status: 'RIDER_ON_THE_WAY',
          eta: { ...way.eta, minutesLow: -4, minutesHigh: null },
        }),
        null,
        false,
      ),
    ).toBeNull();
  });

  it('copies the order number when a clipboard is available', async () => {
    await expect(copyOrderNumber('#MM')).resolves.toBe(true);
    await expect(
      copyOrderNumber('#MM', () => {
        throw new Error('missing');
      }),
    ).resolves.toBe(false);
    await expect(
      copyOrderNumber('#MM', () => ({
        setStringAsync: async () => {
          throw new Error('denied');
        },
      })),
    ).resolves.toBe(false);
    await expect(
      copyOrderNumber('#MM', () => ({ setStringAsync: async () => true })),
    ).resolves.toBe(true);
    expect(loadClipboard(() => ({ setStringAsync: async () => true }))).toBeTruthy();
  });

  it('describes every status the sheet can show', () => {
    const now = Date.parse(created) + 10 * 60_000;
    const waiting = trackingPresentation(order());
    const one = trackingPresentation(
      order({ lines: [{ ...order().lines[0]!, qty: 1 }], createdAt: 'nope' }),
    );
    expect(one.itemsLine).toContain('1 item');
    expect(one.placedLine).toBe('Order number');
    expect(waiting.title).toBe('Waiting to confirm');
    expect(waiting.footer).toBe('cancel');
    expect(waiting.pill).toContain('Live');
    expect(waiting.statusCard?.accent).toContain('32–47');
    expect(waiting.pins.map((pin) => pin.kind)).toEqual(['pharmacy', 'home']);
    expect(waiting.licence).toContain('KA-1');
    expect(waiting.pharmacist).toContain('Meena Rao');
    expect(waiting.deliverTo).toBe('Deliver to · Home');
    expect(waiting.receiver).toContain('Priya');
    expect(waiting.callPharmacy?.url).toContain('tel:');
    expect(waiting.storeUrl).toContain('12.93');

    const rx = trackingPresentation(order({ status: 'PRESCRIPTION_PENDING' }), { now });
    expect(rx.title).toBe('Waiting on a prescription');
    expect(rx.footer).toBe('cancel');

    const finding = trackingPresentation(
      order({
        status: 'ASSIGNING_RIDER',
        eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
        pharmacies: [],
        address: null,
      }),
      { now },
    );
    expect(finding.title).toBe('Finding a rider');
    expect(finding.footer).toBe('help');
    expect(finding.statusCard?.accent).toBeNull();
    expect(finding.pharmacyName).toBe('Pharmacy');
    expect(finding.body).toContain('the pharmacy');
    expect(finding.deliverTo).toBeNull();
    expect(finding.licence).toBeNull();
    expect(finding.callPharmacy).toBeNull();
    expect(finding.storeUrl).toBeNull();
    expect(finding.receiver).toBeNull();

    const assigned = trackingPresentation(
      order({
        status: 'RIDER_ASSIGNED',
        rider: { phone: '919800000099', displayName: 'Rae' },
        address: { ...order().address!, label: '', receiverName: 'Priya', receiverPhone: '' },
      }),
      { now, riderPin: { latitude: 12.94, longitude: 77.59 } },
    );
    expect(assigned.stage).toBe('packing');
    expect(assigned.rider?.subtitle).toBe('Heading to HealthFirst Chemist');
    expect(assigned.callRider?.label).toBe('Call rider');
    expect(assigned.pins.map((pin) => pin.kind)).toContain('rider');
    expect(assigned.deliverTo).toBe('Deliver to · Home');
    expect(assigned.receiver).toBe('Priya');

    const atStore = trackingPresentation(order({ status: 'RIDER_ARRIVED_PHARMACY' }), { now });
    expect(atStore.title).toBe('Collecting your order');
    expect(atStore.rider?.subtitle).toBe('At the pharmacy');

    const moving = trackingPresentation(order({ status: 'RIDER_ON_THE_WAY' }), {
      now,
      durationSeconds: 540,
    });
    expect(moving.title).toBe('Arriving in 9 min');
    expect(moving.minutes).toBe(9);
    expect(moving.rider?.subtitle).toBe('About 9 min away');
    expect(moving.late).toBe(false);

    const quiet = trackingPresentation(
      order({
        status: 'RIDER_ON_THE_WAY',
        eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
      }),
      { now, durationSeconds: null },
    );
    expect(quiet.title).toBe('Out for delivery');
    expect(quiet.minutes).toBeNull();
    expect(quiet.rider?.subtitle).toBe('Heading to Home');

    const late = trackingPresentation(
      order({
        status: 'RIDER_ON_THE_WAY',
        eta: { distanceKm: 1, minutesLow: null, minutesHigh: 5 },
        rider: { phone: '12', displayName: 'Rae' },
      }),
      { now: Date.parse(created) + 6 * 60_000 },
    );
    expect(late.late).toBe(true);
    expect(late.title).toBe('Taking longer than usual');
    expect(late.body).toContain('5 min');
    expect(late.rider?.subtitle).toBe('Running late');
    expect(late.callRider).toBeNull();

    const lateRange = trackingPresentation(order({ status: 'RIDER_ON_THE_WAY' }), {
      now: Date.parse(created) + 60 * 60_000,
    });
    expect(lateRange.body).toContain('32–47');

    const door = trackingPresentation(
      order({
        status: 'RIDER_ARRIVED_CUSTOMER',
        address: { ...order().address!, receiverName: '', receiverPhone: '9845012345' },
        paymentMethod: 'UPI',
      }),
      { now },
    );
    expect(door.title).toBe('Rider has arrived');
    expect(door.rider?.subtitle).toBe('At your door');
    expect(door.receiver).toContain('+91');
    expect(door.payLine).toContain('UPI');

    const delivered = trackingPresentation(
      order({
        status: 'DELIVERED',
        events: [{ status: 'DELIVERED', occurredAt: '2026-10-30T11:10:00Z' }],
        pharmacies: [{ ...order().pharmacies[0]!, pharmacistName: null }],
      }),
      { now, riderPin: { latitude: 1, longitude: 2 } },
    );
    expect(delivered.stage).toBe('delivered');
    expect(delivered.pill).toContain('Delivered');
    expect(delivered.body).toContain('Delivered');
    expect(delivered.pharmacist).toBeNull();
    expect(delivered.pins.map((pin) => pin.kind)).not.toContain('rider');
    expect(delivered.footer).toBe('help');

    const deliveredBare = trackingPresentation(
      order({
        status: 'DELIVERED',
        updatedAt: 'nope',
        events: [],
        pharmacies: [{ ...order().pharmacies[0]!, drugLicenceNo: null }],
      }),
      { now },
    );
    expect(deliveredBare.body).toBe('Delivered.');
    expect(deliveredBare.licence).toBeNull();

    const cancelled = trackingPresentation(
      order({
        status: 'CANCELLED',
        events: [{ status: 'CANCELLED', occurredAt: '2026-10-30T11:20:00Z' }],
      }),
      { now },
    );
    expect(cancelled.footer).toBe('reorder');
    expect(cancelled.pillTone).toBe('cancelled');
    expect(cancelled.body).toContain('Nothing was charged.');
    expect(cancelled.payLine).toBe('Not charged');

    const refunded = trackingPresentation(
      order({
        status: 'CANCELLED',
        updatedAt: 'nope',
        events: [],
        payment: {
          provider: 'cashfree',
          status: 'PAID',
          environment: 'sandbox',
          orderId: 'ord-42',
          sessionId: null,
        },
      }),
      { now },
    );
    expect(refunded.body).toContain('A refund is on the way.');
    expect(refunded.payLine).toContain('Cash on Delivery');

    const named = trackingPresentation(
      order({
        pharmacies: [{ ...order().pharmacies[0]!, name: '  ' }],
        address: { ...order().address!, label: 'office' },
      }),
      { now },
    );
    expect(named.pharmacyName).toBe('Pharmacy');
    expect(named.deliverTo).toBe('Deliver to · Office');
  });
});
