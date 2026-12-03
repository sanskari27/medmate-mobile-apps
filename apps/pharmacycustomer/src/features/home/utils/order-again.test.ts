import type { CustomerOrder, OrderLine } from '../types/order-detail';
import {
  latestOrder,
  orderAgainItems,
  orderAgainPreview,
  orderAgainUnitCount,
} from './order-again';

function line(overrides: Partial<OrderLine> = {}): OrderLine {
  return {
    pharmacyId: 'ph-1',
    productId: 'p1',
    name: 'Moov Cool Therapy Gel',
    image: 'https://cdn.example/moov.png',
    qty: 1,
    unitPrice: '38.00',
    lineTotal: '38.00',
    requiresPrescription: false,
    ...overrides,
  };
}

function order(overrides: Partial<CustomerOrder> = {}): CustomerOrder {
  return {
    id: 'ord-1',
    status: 'DELIVERED',
    statusNote: null,
    paymentMethod: 'COD',
    deliveryType: 'STANDARD',
    couponCode: null,
    prescriptionUploadId: null,
    lines: [line()],
    pharmacies: [],
    address: null,
    deliveryInstructions: null,
    eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
    reward: { earned: 0, walletBalance: 0 },
    currency: 'INR',
    merchandise: '38.00',
    delivery: '0.00',
    discount: '0.00',
    taxTotal: '0.00',
    platformFee: '0.00',
    handlingFee: '0.00',
    codFee: '0.00',
    instantFee: '0.00',
    payable: '38.00',
    createdAt: '2026-10-30T10:42:00Z',
    updatedAt: '2026-10-30T10:42:00Z',
    events: [],
    payment: null,
    ...overrides,
  };
}

describe('order-again', () => {
  it('picks the newest order by createdAt', () => {
    expect(latestOrder([])).toBeNull();
    const older = order({ id: 'old', createdAt: '2026-10-01T00:00:00Z' });
    const newer = order({ id: 'new', createdAt: '2026-11-01T00:00:00Z' });
    expect(latestOrder([older, newer])?.id).toBe('new');
    expect(latestOrder([newer, older])?.id).toBe('new');
  });

  it('merges duplicate product lines and previews the first three', () => {
    const items = orderAgainItems(
      order({
        lines: [
          line({ productId: 'a', name: 'A', qty: 1 }),
          line({ productId: 'a', name: 'A', qty: 2, pharmacyId: 'ph-2' }),
          line({ productId: 'b', name: 'B', qty: 1 }),
          line({ productId: 'c', name: 'C', qty: 1 }),
          line({ productId: 'd', name: 'D', qty: 4 }),
        ],
      }),
    );
    expect(items).toEqual([
      expect.objectContaining({ productId: 'a', qty: 3 }),
      expect.objectContaining({ productId: 'b', qty: 1 }),
      expect.objectContaining({ productId: 'c', qty: 1 }),
      expect.objectContaining({ productId: 'd', qty: 4 }),
    ]);
    expect(orderAgainPreview(items)).toHaveLength(3);
    expect(orderAgainUnitCount(items)).toBe(9);
  });
});
