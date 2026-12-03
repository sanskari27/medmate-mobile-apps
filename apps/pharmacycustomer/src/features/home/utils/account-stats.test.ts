import type { CustomerOrder } from '../types/order-detail';
import { accountStats } from './account-stats';

function order(status: string): CustomerOrder {
  return {
    id: status,
    status,
    statusNote: null,
    paymentMethod: 'COD',
    deliveryType: 'STANDARD',
    couponCode: null,
    prescriptionUploadId: null,
    lines: [],
    pharmacies: [],
    address: null,
    deliveryInstructions: null,
    eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
    reward: { earned: 0, walletBalance: 0 },
    currency: 'INR',
    merchandise: '0.00',
    delivery: '0.00',
    discount: '0.00',
    taxTotal: '0.00',
    platformFee: '0.00',
    handlingFee: '0.00',
    codFee: '0.00',
    instantFee: '0.00',
    payable: '0.00',
    createdAt: '2026-10-30T10:42:00Z',
    updatedAt: '2026-10-30T10:42:00Z',
    events: [],
    payment: null,
  };
}

describe('accountStats', () => {
  it('counts orders, delivered, in-progress, and prescriptions', () => {
    expect(
      accountStats(
        [
          order('CONFIRMATION_PENDING'),
          order('DELIVERED'),
          order('CANCELLED'),
          order('RIDER_ON_THE_WAY'),
        ],
        3,
      ),
    ).toEqual({ orders: 4, delivered: 1, inProgress: 2, prescriptions: 3 });
    expect(accountStats([], 0)).toEqual({
      orders: 0,
      delivered: 0,
      inProgress: 0,
      prescriptions: 0,
    });
  });
});
