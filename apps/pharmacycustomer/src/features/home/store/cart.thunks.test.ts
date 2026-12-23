import { createAppStore } from '../../../store/store';
import { idleHomeApi, signedInState, testExtra } from '../../../../test/render';
import { idleAuthApi } from '../../../../test/render';
import { createMemorySessionStore } from '../../../services/storage/session-store';
import type { HomeApi } from '../api/home.api';
import { emptyCartDetail } from '../utils/cart-detail';
import {
  confirmPayment,
  listOrders,
  cancelOrder,
  loadOrder,
  placeOrder,
  reopenPayment,
  runCartAction,
} from './cart.thunks';

describe('cart.thunks', () => {
  it('runs cart actions and places an order', async () => {
    const detail = { ...emptyCartDetail, checkoutAllowed: true };
    const homeApi = idleHomeApi({
      readCartDetail: jest.fn(async () => detail),
      updateLine: jest.fn(async () => detail),
      removeLine: jest.fn(async () => detail),
      choosePharmacies: jest.fn(async () => detail),
      setDeliveryType: jest.fn(async () => detail),
      setPaymentMethod: jest.fn(async () => detail),
      applyCartCoupon: jest.fn(async () => detail),
      clearCoupon: jest.fn(async () => detail),
      attachPrescription: jest.fn(async () => detail),
      checkout: jest.fn(async () => ({
        id: 'ord-1',
        status: 'CONFIRMATION_PENDING',
        payable: '10.00',
      })) as unknown as HomeApi['checkout'],
      listOrders: jest.fn(async () => ({
        orders: [{ id: 'ord-1' }],
        stats: { orders: 1, active: 1, spentOnDelivered: '0.00' },
      })) as unknown as HomeApi['listOrders'],
      getOrder: jest.fn(async () => ({ id: 'ord-1' })) as unknown as HomeApi['getOrder'],
      confirmPayment: jest.fn(async () => ({
        id: 'ord-1',
        status: 'CONFIRMATION_PENDING',
      })) as unknown as HomeApi['confirmPayment'],
      reopenPayment: jest.fn(async () => ({
        id: 'ord-1',
        status: 'PAYMENT_PENDING',
        payment: {
          provider: 'cashfree',
          status: 'PENDING',
          environment: 'sandbox',
          orderId: 'ord-1',
          sessionId: 'session-2',
        },
      })) as unknown as HomeApi['reopenPayment'],
    });
    const store = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore(), undefined, homeApi),
      signedInState(),
    );

    await expect(store.dispatch(runCartAction({ kind: 'load' }))).resolves.toMatchObject({
      payload: detail,
    });
    await store.dispatch(runCartAction({ kind: 'qty', productId: 'P1', qty: 2 }));
    await store.dispatch(runCartAction({ kind: 'remove', productId: 'P1' }));
    await store.dispatch(runCartAction({ kind: 'pharmacies', pharmacyIds: ['ph-1'] }));
    await store.dispatch(runCartAction({ kind: 'delivery', type: 'STANDARD' }));
    await store.dispatch(runCartAction({ kind: 'payment', type: 'COD' }));
    await store.dispatch(runCartAction({ kind: 'coupon', code: 'SAVE' }));
    await store.dispatch(runCartAction({ kind: 'clearCoupon' }));
    await store.dispatch(runCartAction({ kind: 'prescription', uploadId: 'rx-1' }));
    await expect(store.dispatch(placeOrder('95.00'))).resolves.toMatchObject({
      payload: { id: 'ord-1' },
    });
    await expect(store.dispatch(listOrders())).resolves.toMatchObject({
      payload: { orders: [{ id: 'ord-1' }], stats: { orders: 1, active: 1 } },
    });
    await expect(store.dispatch(loadOrder('ord-1'))).resolves.toMatchObject({
      payload: { id: 'ord-1' },
    });
    await expect(store.dispatch(confirmPayment('ord-1'))).resolves.toMatchObject({
      payload: { id: 'ord-1', status: 'CONFIRMATION_PENDING' },
    });
    await expect(store.dispatch(reopenPayment('ord-1'))).resolves.toMatchObject({
      payload: { id: 'ord-1', payment: { sessionId: 'session-2' } },
    });
  });

  it('rejects when signed out', async () => {
    const store = createAppStore(testExtra(idleAuthApi(), createMemorySessionStore()));
    const result = await store.dispatch(runCartAction({ kind: 'load' }));
    expect(runCartAction.rejected.match(result)).toBe(true);
    const placed = await store.dispatch(placeOrder('95.00'));
    expect(placeOrder.rejected.match(placed)).toBe(true);
    expect(listOrders.rejected.match(await store.dispatch(listOrders()))).toBe(true);
    expect(loadOrder.rejected.match(await store.dispatch(loadOrder('ord-1')))).toBe(true);
    expect(cancelOrder.rejected.match(await store.dispatch(cancelOrder('ord-1')))).toBe(true);
    expect(confirmPayment.rejected.match(await store.dispatch(confirmPayment('ord-1')))).toBe(true);
    expect(reopenPayment.rejected.match(await store.dispatch(reopenPayment('ord-1')))).toBe(true);
  });

  it('rejects API failures', async () => {
    const homeApi = idleHomeApi({
      readCartDetail: jest.fn(async () => {
        throw new Error('cart down');
      }),
      checkout: jest.fn(async () => {
        throw new Error('checkout down');
      }),
      listOrders: jest.fn(async () => {
        throw new Error('orders down');
      }),
      getOrder: jest.fn(async () => {
        throw new Error('order down');
      }),
      confirmPayment: jest.fn(async () => {
        throw new Error('confirm down');
      }),
      reopenPayment: jest.fn(async () => {
        throw new Error('reopen down');
      }),
    });
    const store = createAppStore(
      testExtra(idleAuthApi(), createMemorySessionStore(), undefined, homeApi),
      signedInState(),
    );
    const result = await store.dispatch(runCartAction({ kind: 'load' }));
    expect(result.payload).toBe('cart down');
    const placed = await store.dispatch(placeOrder('95.00'));
    expect(placed.payload).toBe('checkout down');
    expect((await store.dispatch(listOrders())).payload).toBe('orders down');
    expect((await store.dispatch(loadOrder('ord-1'))).payload).toBe('order down');
    expect((await store.dispatch(confirmPayment('ord-1'))).payload).toBe('confirm down');
    expect((await store.dispatch(reopenPayment('ord-1'))).payload).toBe('reopen down');
  });
});
