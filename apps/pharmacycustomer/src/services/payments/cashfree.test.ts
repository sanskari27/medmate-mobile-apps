import { CFEnvironment, CFSession } from 'cashfree-pg-api-contract';
import { CFPaymentGatewayService } from 'react-native-cashfree-pg-sdk';

import {
  bindCashfreeCallback,
  openCashfreeCheckout,
  paymentReturnOrderId,
  unbindCashfreeCallback,
} from './cashfree';

describe('cashfree helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('binds and unbinds the SDK callback', () => {
    const callback = { onVerify: jest.fn(), onError: jest.fn() };
    bindCashfreeCallback(callback);
    expect(CFPaymentGatewayService.setCallback).toHaveBeenCalledWith(callback);
    unbindCashfreeCallback();
    expect(CFPaymentGatewayService.removeCallback).toHaveBeenCalled();
  });

  it('opens web checkout with a sandbox session', () => {
    openCashfreeCheckout({
      provider: 'cashfree',
      status: 'PENDING',
      environment: 'sandbox',
      orderId: 'ord-1',
      sessionId: 'session-1',
    });
    expect(CFPaymentGatewayService.doWebPayment).toHaveBeenCalledWith(expect.any(CFSession));
    const session = (CFPaymentGatewayService.doWebPayment as jest.Mock).mock
      .calls[0][0] as CFSession;
    expect(session).toMatchObject({
      sessionId: 'session-1',
      orderId: 'ord-1',
      environment: CFEnvironment.SANDBOX,
    });
  });

  it('opens web checkout in production', () => {
    openCashfreeCheckout({
      provider: 'cashfree',
      status: 'PENDING',
      environment: 'production',
      orderId: 'ord-9',
      sessionId: 'session-9',
    });
    const session = (CFPaymentGatewayService.doWebPayment as jest.Mock).mock
      .calls[0][0] as CFSession;
    expect(session.environment).toBe(CFEnvironment.PRODUCTION);
  });

  it('rejects a missing session', () => {
    expect(() =>
      openCashfreeCheckout({
        provider: 'cashfree',
        status: 'FAILED',
        environment: 'sandbox',
        orderId: 'ord-1',
        sessionId: null,
      }),
    ).toThrow('Payment session is missing');
  });

  it('reads the order id from the return URL', () => {
    expect(paymentReturnOrderId('medmate-pharmacycustomer://payment/return?order_id=ord-1')).toBe(
      'ord-1',
    );
    expect(paymentReturnOrderId('https://example.com/payment/return?order_id=ord-1')).toBeNull();
    expect(paymentReturnOrderId('medmate-pharmacycustomer://other?order_id=ord-1')).toBeNull();
    expect(paymentReturnOrderId('medmate-pharmacycustomer://payment/return')).toBeNull();
    expect(paymentReturnOrderId('not a url')).toBeNull();
  });
});
