import type { CustomerOrder } from '../types/order-detail';
import {
  deliveryFeeLabel,
  deliveryTypeLabel,
  etaLabel,
  etaSubtitle,
  formatOrderAddress,
  formatPlacedAt,
  needsPrescriptionStep,
  paymentMethodLabel,
  pharmacyInitials,
  placedHeader,
  primaryPharmacy,
  statusBadge,
  timelineSteps,
} from './order-placed';
import {
  orderPlacedBadge,
  orderPlacedBadgeCancelled,
  orderPlacedBadgeDelivered,
  orderPlacedBadgePacking,
  orderPlacedBadgeWay,
  orderPlacedCancelTitle,
  orderPlacedCancelledPaid,
  orderPlacedCancelledTitle,
  orderPlacedCancelledUnpaid,
  orderPlacedDeliveredHelpTitle,
  orderPlacedDeliveredLine,
  orderPlacedEtaBanner,
  orderPlacedEtaSub,
  orderPlacedHappenedAccent,
  orderPlacedHappenedLead,
  orderPlacedHelpTitle,
  orderPlacedItemsLine,
  orderPlacedKeepReady,
  orderPlacedLicenceLine,
  orderPlacedNextAccent,
  orderPlacedNextLead,
  orderPlacedNextPacked,
  orderPlacedNextPackedBody,
  orderPlacedNextPackedBodyOtc,
  orderPlacedNextRx,
  orderPlacedNextWay,
  orderPlacedPaid,
  orderPlacedPaymentLine,
  orderPlacedQty,
  orderPlacedRewardEarned,
  orderPlacedShortId,
  orderPlacedStatusLabel,
  orderPlacedTitle,
  orderPlacedTitleCancelled,
  orderPlacedTitleDelivered,
  orderPlacedTitlePacking,
  orderPlacedTitleWay,
  orderPlacedToPay,
  orderPlacedTotal,
  orderPlacedWalletBalance,
  orderStatusDetail,
} from './copy';

const order: CustomerOrder = {
  id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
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
      name: 'Telma',
      image: null,
      qty: 1,
      unitPrice: '161.00',
      lineTotal: '161.00',
      requiresPrescription: true,
    },
  ],
  pharmacies: [
    {
      pharmacyId: 'ph-1',
      name: 'HealthFirst Chemist',
      distanceKm: 1.2,
      drugLicenceNo: 'KA-DL-22118',
      pharmacistName: 'Meena Rao',
      merchandise: '161.00',
      delivery: '0.00',
      discount: '0.00',
      payable: '166.00',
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
  deliveryInstructions: 'Leave at the door',
  eta: { distanceKm: 1.2, minutesLow: 20, minutesHigh: 35 },
  reward: { earned: 15, walletBalance: 15 },
  currency: 'INR',
  merchandise: '161.00',
  delivery: '0.00',
  discount: '0.00',
  taxTotal: '0.00',
  platformFee: '0.00',
  handlingFee: '5.00',
  codFee: '0.00',
  instantFee: '0.00',
  payable: '166.00',
  createdAt: '2026-10-30T10:42:00Z',
  updatedAt: '2026-10-30T10:42:00Z',
  events: [],
  payment: null,
};

describe('order placed helpers', () => {
  it('formats pharmacy, address, eta and status copy', () => {
    expect(primaryPharmacy(order)?.name).toBe('HealthFirst Chemist');
    expect(pharmacyInitials('HealthFirst Chemist')).toBe('HC');
    expect(pharmacyInitials(null)).toBe('MM');
    expect(pharmacyInitials('')).toBe('MM');
    expect(formatOrderAddress(order.address!)).toContain('Home');
    expect(formatOrderAddress(order.address!)).toContain('Flat 302');
    expect(
      formatOrderAddress({
        label: '',
        line1: 'Line',
        line2: '',
        landmark: '  ',
        city: 'City',
        pincode: '560001',
        receiverName: 'A',
        receiverPhone: '9',
      }),
    ).toBe('Line, City, 560001');
    expect(etaLabel(order)).toBe(orderPlacedEtaBanner(20, 35));
    expect(
      etaLabel({ ...order, eta: { distanceKm: null, minutesLow: null, minutesHigh: null } }),
    ).toBeNull();
    expect(etaSubtitle(order)).toBe(orderPlacedEtaSub('STANDARD'));
    expect(etaSubtitle({ ...order, deliveryType: 'INSTANT' })).toBe(orderPlacedEtaSub('INSTANT'));
    expect(orderPlacedEtaSub('EXPRESS')).toBe('EXPRESS delivery');
    expect(orderPlacedItemsLine(1, 'HealthFirst Chemist')).toBe('1 item · HealthFirst Chemist');
    expect(orderPlacedItemsLine(3, 'HealthFirst Chemist')).toBe('3 items · HealthFirst Chemist');
    expect(deliveryFeeLabel(order)).toContain('Standard');
    expect(paymentMethodLabel('COD')).toBe('Cash on Delivery');
    expect(statusBadge(order)).toBe('Confirmation pending');
    expect(orderPlacedShortId(order.id)).toBe('#AAAAAA');
    expect(orderPlacedLicenceLine('KA-DL-22118', 'Meena Rao')).toContain('Pharmacist');
    expect(orderPlacedPaymentLine('COD', '30 Oct')).toContain(
      'Cash on Delivery · Pay when it arrives · Placed 30 Oct',
    );
    expect(orderPlacedStatusLabel('RIDER_ON_THE_WAY')).toBe('On the way');
    expect(orderPlacedStatusLabel('RIDER_ARRIVED_CUSTOMER')).toBe('At your door');
    expect(orderPlacedStatusLabel('ASSIGNING_RIDER')).toBe('Finding a rider');
    expect(orderPlacedStatusLabel('PRESCRIPTION_PENDING')).toBe('Prescription pending');
    expect(orderPlacedStatusLabel('RIDER_ASSIGNED')).toBe('Rider assigned');
    expect(orderPlacedStatusLabel('RIDER_ARRIVED_PHARMACY')).toBe('At the pharmacy');
    expect(orderPlacedStatusLabel('DELIVERED')).toBe('Delivered');
    expect(orderPlacedStatusLabel('CANCELLED')).toBe('Cancelled');
    expect(orderPlacedStatusLabel('OTHER')).toBe('OTHER');
    expect(deliveryTypeLabel('INSTANT')).toBe('Instant');
    expect(deliveryTypeLabel('STANDARD')).toBe('Standard');
    expect(deliveryTypeLabel('OTHER')).toBe('OTHER');
    expect(deliveryFeeLabel({ ...order, delivery: '20.00' })).toContain('₹20');
    expect(paymentMethodLabel('UPI')).toBe('UPI');
    expect(formatPlacedAt('not-a-date')).toBe('not-a-date');
    expect(formatPlacedAt(order.createdAt)).toContain('30');
    expect(orderPlacedKeepReady('₹10')).toContain('₹10');
    expect(orderPlacedQty(2)).toBe('Qty 2');
    expect(orderPlacedRewardEarned(15)).toContain('15');
    expect(orderPlacedWalletBalance(20)).toContain('20');
    expect(orderPlacedLicenceLine(null, null)).toBe('');
    expect(orderPlacedPaymentLine('UPI', 'now')).toContain('UPI');
    expect(primaryPharmacy({ ...order, pharmacies: [] })).toBeNull();
    expect(needsPrescriptionStep(order)).toBe(true);
    expect(
      needsPrescriptionStep({
        ...order,
        lines: [{ ...order.lines[0]!, requiresPrescription: false }],
      }),
    ).toBe(false);
  });

  it('maps timeline steps from status and skips Rx when unused', () => {
    expect(timelineSteps(order).map((step) => step.title)).toEqual([
      orderPlacedNextRx,
      orderPlacedNextPacked,
      orderPlacedNextWay,
    ]);
    expect(timelineSteps(order).map((step) => step.active)).toEqual([false, true, false]);
    expect(timelineSteps(order).map((step) => step.done)).toEqual([true, false, false]);
    expect(
      timelineSteps({ ...order, status: 'PRESCRIPTION_PENDING' }).map((step) => step.active),
    ).toEqual([true, false, false]);
    expect(timelineSteps({ ...order, status: 'ASSIGNING_RIDER' }).map((step) => step.done)).toEqual(
      [true, true, false],
    );
    expect(timelineSteps({ ...order, status: 'RIDER_ASSIGNED' })[1]?.done).toBe(true);
    expect(timelineSteps({ ...order, status: 'RIDER_ON_THE_WAY' })[2]?.active).toBe(true);
    expect(timelineSteps({ ...order, status: 'RIDER_ARRIVED_CUSTOMER' })[2]?.active).toBe(true);
    expect(timelineSteps({ ...order, status: 'DELIVERED' })[2]?.done).toBe(true);
    expect(timelineSteps({ ...order, status: 'CANCELLED' })[0]?.done).toBe(true);
    expect(timelineSteps({ ...order, status: 'UNKNOWN' })[0]?.active).toBe(false);

    expect(timelineSteps(order)[1]?.body).toBe(orderPlacedNextPackedBody);

    const otc = {
      ...order,
      lines: [{ ...order.lines[0]!, requiresPrescription: false }],
    };
    expect(timelineSteps(otc).map((step) => step.key)).toEqual(['packed', 'way']);
    expect(timelineSteps(otc).map((step) => step.title)).not.toContain(orderPlacedNextRx);
    expect(timelineSteps(otc)[0]?.body).toBe(orderPlacedNextPackedBodyOtc);
    expect(timelineSteps(otc)[0]?.active).toBe(true);
    expect(timelineSteps({ ...otc, status: 'ASSIGNING_RIDER' })[0]?.done).toBe(true);
    expect(timelineSteps({ ...otc, status: 'RIDER_ASSIGNED' })[0]?.done).toBe(true);
  });

  it('changes the placed header with the current status', () => {
    const placed = placedHeader(order);
    expect(placed.stage).toBe('placed');
    expect(placed.icon).toBe('check');
    expect(placed.badge).toBe(orderPlacedBadge);
    expect(placed.title).toBe(orderPlacedTitle);
    expect(placed.subtitle).toContain('Cash on Delivery');
    expect(placed.showEta).toBe(true);
    expect(placed.showTimeline).toBe(true);
    expect(placed.timelineLead).toBe(orderPlacedNextLead);
    expect(placed.timelineAccent).toBe(orderPlacedNextAccent);
    expect(placed.payableLabel).toBe(orderPlacedToPay);
    expect(placed.showKeepReady).toBe(true);
    expect(placed.helpTitle).toBe(orderPlacedCancelTitle);

    const waiting = placedHeader({ ...order, status: 'PRESCRIPTION_PENDING' });
    expect(waiting.helpTitle).toBe(orderPlacedCancelTitle);
    expect(waiting.badge).toBe(orderPlacedBadge);

    const packing = placedHeader({ ...order, status: 'RIDER_ARRIVED_PHARMACY' });
    expect(packing.stage).toBe('packing');
    expect(packing.icon).toBe('box');
    expect(packing.badge).toBe(orderPlacedBadgePacking);
    expect(packing.title).toBe(orderPlacedTitlePacking);
    expect(packing.subtitle).toBe(orderStatusDetail('RIDER_ARRIVED_PHARMACY', true, null));
    expect(packing.helpTitle).toBe(orderPlacedHelpTitle);
    expect(packing.showEta).toBe(true);

    const way = placedHeader({ ...order, status: 'RIDER_ON_THE_WAY', paymentMethod: 'UPI' });
    expect(way.stage).toBe('way');
    expect(way.icon).toBe('scooter');
    expect(way.badge).toBe(orderPlacedBadgeWay);
    expect(way.title).toBe(orderPlacedTitleWay);
    expect(way.payableLabel).toBe(orderPlacedPaid);
    expect(way.showKeepReady).toBe(false);
    expect(way.showEta).toBe(true);

    const delivered = placedHeader({
      ...order,
      status: 'DELIVERED',
      updatedAt: '2026-10-30T12:00:00Z',
      events: [{ status: 'DELIVERED', occurredAt: '2026-10-30T11:15:00Z' }],
    });
    expect(delivered.badge).toBe(orderPlacedBadgeDelivered);
    expect(delivered.title).toBe(orderPlacedTitleDelivered);
    expect(delivered.subtitle).toBe(
      orderPlacedDeliveredLine(formatPlacedAt('2026-10-30T11:15:00Z')),
    );
    expect(delivered.timelineLead).toBe(orderPlacedHappenedLead);
    expect(delivered.timelineAccent).toBe(orderPlacedHappenedAccent);
    expect(delivered.showEta).toBe(false);
    expect(delivered.showTimeline).toBe(true);
    expect(delivered.payableLabel).toBe(orderPlacedPaid);
    expect(delivered.helpTitle).toBe(orderPlacedDeliveredHelpTitle);

    const deliveredFallback = placedHeader({
      ...order,
      status: 'DELIVERED',
      events: [],
      updatedAt: '2026-10-30T12:00:00Z',
    });
    expect(deliveredFallback.subtitle).toBe(
      orderPlacedDeliveredLine(formatPlacedAt('2026-10-30T12:00:00Z')),
    );

    const cancelled = placedHeader({ ...order, status: 'CANCELLED' });
    expect(cancelled.stage).toBe('cancelled');
    expect(cancelled.icon).toBe('x');
    expect(cancelled.badge).toBe(orderPlacedBadgeCancelled);
    expect(cancelled.title).toBe(orderPlacedTitleCancelled);
    expect(cancelled.subtitle).toBe(orderPlacedCancelledUnpaid);
    expect(cancelled.showTimeline).toBe(false);
    expect(cancelled.showEta).toBe(false);
    expect(cancelled.payableLabel).toBe(orderPlacedTotal);
    expect(cancelled.helpTitle).toBe(orderPlacedCancelledTitle);
    expect(cancelled.helpBody).toBe(orderPlacedCancelledUnpaid);

    const refunded = placedHeader({
      ...order,
      status: 'CANCELLED',
      payment: {
        provider: 'cashfree',
        status: 'PAID',
        environment: 'sandbox',
        orderId: order.id,
        sessionId: null,
      },
    });
    expect(refunded.subtitle).toBe(orderPlacedCancelledPaid);
    expect(refunded.helpBody).toBe(orderPlacedCancelledPaid);
    expect(refunded.payableLabel).toBe(orderPlacedPaid);
  });
});
