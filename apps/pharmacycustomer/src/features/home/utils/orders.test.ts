import type { CustomerOrder } from '../types/order-detail';
import { orderStatusDetail, ordersSpentLabel, ordersTabLabel } from './copy';
import {
  clusterCheckoutOrders,
  filterOrdersByTab,
  formatOrderWhen,
  groupOrdersByMonth,
  orderCardA11y,
  orderCardPrimaryLabel,
  orderCardSummary,
  orderItemNames,
  orderPharmacyLabel,
  orderPharmacyMark,
  orderProgressFilled,
  orderProgressTotal,
  orderStatusIcon,
  orderStatusSubcopy,
  ordersEmptyForTab,
  ordersTabCounts,
  sumPayables,
  tabTitle,
} from './orders';

function order(overrides: Partial<CustomerOrder> = {}): CustomerOrder {
  return {
    id: 'ord-1',
    status: 'CONFIRMATION_PENDING',
    statusNote: null,
    paymentMethod: 'COD',
    deliveryType: 'STANDARD',
    couponCode: null,
    prescriptionUploadId: null,
    lines: [
      {
        pharmacyId: 'ph-1',
        productId: 'p1',
        name: 'Moov',
        image: null,
        qty: 2,
        unitPrice: '38.00',
        lineTotal: '76.00',
        requiresPrescription: true,
      },
    ],
    pharmacies: [
      {
        pharmacyId: 'ph-1',
        name: 'HealthFirst Chemist',
        distanceKm: 1,
        drugLicenceNo: null,
        pharmacistName: null,
        merchandise: '76.00',
        delivery: '0.00',
        discount: '0.00',
        payable: '76.00',
      },
    ],
    address: null,
    deliveryInstructions: null,
    eta: { distanceKm: null, minutesLow: null, minutesHigh: null },
    reward: { earned: 0, walletBalance: 0 },
    currency: 'INR',
    merchandise: '76.00',
    delivery: '0.00',
    discount: '0.00',
    taxTotal: '0.00',
    platformFee: '0.00',
    handlingFee: '0.00',
    codFee: '0.00',
    instantFee: '0.00',
    payable: '76.00',
    createdAt: '2026-10-30T10:42:00Z',
    updatedAt: '2026-10-30T10:42:00Z',
    events: [],
    payment: null,
    ...overrides,
  };
}

describe('orders helpers', () => {
  it('counts, filters, and groups by month', () => {
    const rows = [
      order({ id: 'a', status: 'CONFIRMATION_PENDING' }),
      order({ id: 'b', status: 'DELIVERED', createdAt: '2026-09-01T10:00:00Z' }),
      order({ id: 'c', status: 'CANCELLED' }),
    ];
    expect(ordersTabCounts(rows)).toEqual({ active: 1, delivered: 1, cancelled: 1, all: 3 });
    expect(filterOrdersByTab(rows, 'active').map((row) => row.id)).toEqual(['a']);
    expect(filterOrdersByTab(rows, 'delivered').map((row) => row.id)).toEqual(['b']);
    expect(filterOrdersByTab(rows, 'cancelled').map((row) => row.id)).toEqual(['c']);
    expect(filterOrdersByTab(rows, 'all')).toHaveLength(3);
    expect(groupOrdersByMonth(rows).map((group) => group.label)).toEqual([
      'OCTOBER 2026',
      'SEPTEMBER 2026',
    ]);
    expect(ordersEmptyForTab('active')).toContain('active');
    expect(ordersEmptyForTab('delivered')).toContain('delivered');
    expect(ordersEmptyForTab('cancelled')).toContain('cancelled');
    expect(ordersEmptyForTab('all')).toContain('orders');
    expect(tabTitle('all')).toBe('All');
  });

  it('maps status presentation for every flow step', () => {
    expect(orderProgressTotal()).toBe(8);
    expect(orderProgressFilled('PRESCRIPTION_PENDING')).toBe(1);
    expect(orderProgressFilled('DELIVERED')).toBe(8);
    expect(orderProgressFilled('CANCELLED')).toBe(0);
    expect(orderProgressFilled('UNKNOWN')).toBe(0);
    expect(orderStatusIcon('DELIVERED')).toBe('check');
    expect(orderStatusIcon('CANCELLED')).toBe('alert');
    expect(orderStatusIcon('RIDER_ON_THE_WAY')).toBe('scooter');
    expect(orderStatusIcon('RIDER_ARRIVED_CUSTOMER')).toBe('scooter');
    expect(orderStatusIcon('RIDER_ASSIGNED')).toBe('scooter');
    expect(orderStatusIcon('RIDER_ARRIVED_PHARMACY')).toBe('scooter');
    expect(orderStatusIcon('ASSIGNING_RIDER')).toBe('scooter');
    expect(orderStatusIcon('CONFIRMATION_PENDING')).toBe('clock');
    expect(orderCardPrimaryLabel('CONFIRMATION_PENDING')).toBe('Track Order');
    expect(orderCardPrimaryLabel('DELIVERED')).toBe('View order');
    expect(orderCardSummary(order())).toContain('Cash on Delivery');
    expect(orderCardSummary(order({ lines: [{ ...order().lines[0]!, qty: 1 }] }))).toContain(
      '1 item',
    );
    expect(orderItemNames(order())).toContain('Moov');
    expect(orderPharmacyLabel(order({ pharmacies: [] }))).toBe('Pharmacy');
    expect(orderPharmacyMark(order({ pharmacies: [] }))).toBe('MM');
    expect(orderCardA11y(order())).toContain('HealthFirst');
    expect(orderStatusSubcopy(order())).toContain('confirming');
    expect(
      orderStatusSubcopy(order({ lines: [{ ...order().lines[0]!, requiresPrescription: false }] })),
    ).toContain('confirming');
    expect(orderStatusSubcopy(order({ status: 'CANCELLED', statusNote: 'Out of stock' }))).toBe(
      'Out of stock',
    );
    expect(orderStatusSubcopy(order({ status: 'CANCELLED', statusNote: '  ' }))).toBe(
      'This order was cancelled',
    );
    expect(orderStatusDetail('PRESCRIPTION_PENDING', true, null)).toContain('Upload');
    expect(orderStatusDetail('CONFIRMATION_PENDING', true, null)).toContain('confirming');
    expect(orderStatusDetail('ASSIGNING_RIDER', false, null)).toContain('assigning');
    expect(orderStatusDetail('RIDER_ASSIGNED', false, null)).toContain('heading');
    expect(orderStatusDetail('RIDER_ARRIVED_PHARMACY', false, null)).toContain('reached');
    expect(orderStatusDetail('RIDER_ON_THE_WAY', false, null)).toContain('bringing');
    expect(orderStatusDetail('RIDER_ARRIVED_CUSTOMER', false, null)).toContain('arrived');
    expect(orderStatusDetail('DELIVERED', false, null)).toContain('delivered');
    expect(orderStatusDetail('OTHER', false, null)).toBe('');
    expect(ordersSpentLabel('274.40')).toBe('₹274');
    expect(ordersSpentLabel('nope')).toBe('₹nope');
    expect(ordersTabLabel('Active', 2)).toBe('Active 2');
    const badMonth = groupOrdersByMonth([order({ createdAt: 'bad-date' })]);
    expect(badMonth[0]!.label).toBe('BAD-DAT');
    expect(formatOrderWhen('2026-10-30T10:42:00Z', new Date('2026-10-30T18:00:00Z'))).toContain(
      'Today',
    );
    expect(formatOrderWhen('2026-10-29T10:42:00Z', new Date('2026-10-30T18:00:00Z'))).toContain(
      'Yesterday',
    );
    expect(formatOrderWhen('2026-10-01T10:42:00Z', new Date('2026-10-30T18:00:00Z'))).toContain(
      'Oct',
    );
    expect(formatOrderWhen('not-a-date')).toBe('not-a-date');
    expect(tabTitle('active')).toBe('Active');
    expect(tabTitle('delivered')).toBe('Delivered');
    expect(tabTitle('cancelled')).toBe('Cancelled');
  });

  it('groups pharmacy orders that share one payment and sums their payables', () => {
    const shared = ['a', 'b'];
    const rows = [
      order({ id: 'a', payable: '100.10', checkoutOrderIds: shared }),
      order({ id: 'b', payable: '20.05', checkoutOrderIds: shared }),
      order({ id: 'c', payable: '5.00' }),
    ];
    const clusters = clusterCheckoutOrders(rows);
    expect(clusters.map((cluster) => cluster.orders.map((row) => row.id))).toEqual([
      ['a', 'b'],
      ['c'],
    ]);
    expect(clusters[0]?.shared).toBe(true);
    expect(clusters[1]?.shared).toBe(false);
    expect(sumPayables(clusters[0]!.orders)).toBe('120.15');
    expect(sumPayables([order({ payable: 'nope' })])).toBe('0.00');
    expect(sumPayables([order({ payable: '-1.50' })])).toBe('-1.50');
    expect(sumPayables([order({ payable: '1.ab' })])).toBe('1.00');
    expect(sumPayables([order({ payable: '' })])).toBe('0.00');
  });
});
