import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from '@medmate/base-components';
import { CFPaymentGatewayService } from 'react-native-cashfree-pg-sdk';

import { idleHomeApi, renderWithStore, signedInState } from '../../../../../test/render';
import type { HomeApi } from '../../api/home.api';
import type { CustomerOrder } from '../../types/order-detail';
import {
  paymentBack,
  paymentConfirming,
  paymentErrorTitle,
  paymentFailedAmount,
  paymentFailedSafeTitle,
  paymentFailedTitle,
  paymentMissingSession,
  paymentMyOrders,
  paymentPayAgain,
  paymentTitle,
  tryAgain,
} from '../../utils/copy';
import { PaymentScreen } from './PaymentScreen';

jest.mock('../../../../services/payments/deep-link', () => ({
  listenPaymentReturn: jest.fn(
    (_orderId: string, _cashfreeOrderId: string | null | undefined, onReturn: () => void) => {
      const store = globalThis as { __paymentReturn?: () => void };
      store.__paymentReturn = onReturn;
      return jest.fn();
    },
  ),
}));

const Stack = createNativeStackNavigator();

function Stub({ label }: { label: string }) {
  return <Text>{label}</Text>;
}

const pending: CustomerOrder = {
  id: 'ord-pay',
  status: 'PAYMENT_PENDING',
  statusNote: null,
  paymentMethod: 'UPI',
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
  merchandise: '100.00',
  delivery: '0.00',
  discount: '0.00',
  taxTotal: '0.00',
  platformFee: '0.00',
  handlingFee: '0.00',
  codFee: '0.00',
  instantFee: '0.00',
  payable: '100.00',
  createdAt: '2026-10-30T10:42:00Z',
  updatedAt: '2026-10-30T10:42:00Z',
  events: [],
  payment: {
    provider: 'cashfree',
    status: 'PENDING',
    environment: 'sandbox',
    orderId: 'ord-pay',
    sessionId: 'session-pay',
  },
};

const settled: CustomerOrder = {
  ...pending,
  status: 'CONFIRMATION_PENDING',
  payment: { ...pending.payment!, status: 'PAID', sessionId: null },
};

function renderPayment(homeApi: Partial<HomeApi>) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Payment">
        <Stack.Screen
          name="Payment"
          component={PaymentScreen}
          initialParams={{ orderId: 'ord-pay' }}
        />
        <Stack.Screen name="OrderPlaced">{() => <Stub label="order-placed" />}</Stack.Screen>
        <Stack.Screen name="Orders">{() => <Stub label="orders-list" />}</Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    { homeApi: idleHomeApi(homeApi), preloadedState: signedInState() },
  );
}

function sdkCallback(): {
  onVerify(orderId: string): void;
  onError(error: unknown, orderId: string): void;
} {
  return (CFPaymentGatewayService.setCallback as jest.Mock).mock.calls[0][0];
}

describe('PaymentScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens Cashfree then confirms on verify', async () => {
    const confirm = jest.fn(async () => settled);
    const view = renderPayment({
      getOrder: jest.fn(async () => pending),
      confirmPayment: confirm,
    });

    expect(await view.findByText(paymentTitle)).toBeTruthy();
    await waitFor(() => expect(CFPaymentGatewayService.doWebPayment).toHaveBeenCalled());
    await act(async () => {
      sdkCallback().onVerify('ord-pay');
    });
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(await view.findByText('order-placed')).toBeTruthy();
  });

  it('confirms after onError and still settles a paid order', async () => {
    const confirm = jest.fn(async () => settled);
    renderPayment({
      getOrder: jest.fn(async () => pending),
      confirmPayment: confirm,
    });
    await waitFor(() => expect(CFPaymentGatewayService.setCallback).toHaveBeenCalled());
    await act(async () => {
      sdkCallback().onError({ message: 'cancelled' }, 'ord-pay');
    });
    await waitFor(() => expect(confirm).toHaveBeenCalled());
  });

  it('shows confirm failure from the SDK callback', async () => {
    const confirm = jest.fn(async () => {
      throw new Error('confirm down');
    });
    const view = renderPayment({
      getOrder: jest.fn(async () => pending),
      confirmPayment: confirm,
    });
    await waitFor(() => expect(CFPaymentGatewayService.setCallback).toHaveBeenCalled());
    await act(async () => {
      sdkCallback().onVerify('ord-pay');
    });
    expect(await view.findByText('confirm down')).toBeTruthy();
  });

  it('surfaces a Cashfree open failure', async () => {
    (CFPaymentGatewayService.doWebPayment as jest.Mock).mockImplementationOnce(() => {
      throw new Error('sdk down');
    });
    const view = renderPayment({
      getOrder: jest.fn(async () => pending),
    });
    expect(await view.findByText('sdk down')).toBeTruthy();
  });

  it('opens a new session when the order has none', async () => {
    const bare: CustomerOrder = {
      ...pending,
      payment: { ...pending.payment!, sessionId: null },
    };
    const reopen = jest.fn(async () => pending);
    renderPayment({
      getOrder: jest.fn(async () => bare),
      reopenPayment: reopen,
    });
    await waitFor(() => expect(reopen).toHaveBeenCalled());
    await waitFor(() => expect(CFPaymentGatewayService.doWebPayment).toHaveBeenCalled());
  });

  it('shows reopen failure when starting without a session', async () => {
    const bare: CustomerOrder = {
      ...pending,
      payment: { ...pending.payment!, sessionId: null },
    };
    const view = renderPayment({
      getOrder: jest.fn(async () => bare),
      reopenPayment: jest.fn(async () => {
        throw new Error('reopen down');
      }),
    });
    expect(await view.findByText('reopen down')).toBeTruthy();
  });

  it('goes to OrderPlaced when reopen finds the order already paid', async () => {
    const bare: CustomerOrder = {
      ...pending,
      payment: { ...pending.payment!, sessionId: null },
    };
    const view = renderPayment({
      getOrder: jest.fn(async () => bare),
      reopenPayment: jest.fn(async () => settled),
    });
    expect(await view.findByText('order-placed')).toBeTruthy();
  });

  it('offers pay again when payment failed', async () => {
    const failed: CustomerOrder = {
      ...pending,
      payment: { ...pending.payment!, status: 'FAILED', sessionId: null },
    };
    const reopen = jest.fn(async () => pending);
    const view = renderPayment({
      getOrder: jest.fn(async () => failed),
      reopenPayment: reopen,
      confirmPayment: jest.fn(async () => failed),
    });
    expect(await view.findByText(paymentFailedTitle)).toBeTruthy();
    expect(view.getByText(paymentFailedAmount)).toBeTruthy();
    expect(view.getByText(paymentFailedSafeTitle)).toBeTruthy();
    expect(view.getByText('₹100')).toBeTruthy();
    fireEvent.press(view.getByLabelText(paymentPayAgain));
    await waitFor(() => expect(reopen).toHaveBeenCalled());
    await waitFor(() => expect(CFPaymentGatewayService.doWebPayment).toHaveBeenCalled());
  });

  it('leaves a failed payment for My orders', async () => {
    const failed: CustomerOrder = {
      ...pending,
      payment: { ...pending.payment!, status: 'FAILED', sessionId: null },
    };
    const view = renderPayment({
      getOrder: jest.fn(async () => failed),
    });
    expect(await view.findByText(paymentFailedTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(paymentMyOrders));
    expect(await view.findByText('orders-list')).toBeTruthy();
  });

  it('shows missing session when reopen has no session', async () => {
    const bare: CustomerOrder = {
      ...pending,
      payment: { ...pending.payment!, sessionId: null, status: 'FAILED' },
    };
    const view = renderPayment({
      getOrder: jest.fn(async () => bare),
      reopenPayment: jest.fn(async () => bare),
    });
    expect(await view.findByText(paymentFailedTitle)).toBeTruthy();
    fireEvent.press(await view.findByLabelText(paymentPayAgain));
    await waitFor(() => expect(view.getByText(paymentMissingSession)).toBeTruthy());
  });

  it('retries after a failed load', async () => {
    const getOrder = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(pending);
    const view = renderPayment({ getOrder });
    expect(await view.findByText(paymentErrorTitle)).toBeTruthy();
    expect(view.getByText('offline')).toBeTruthy();
    fireEvent.press(view.getByLabelText(tryAgain));
    await waitFor(() => expect(CFPaymentGatewayService.doWebPayment).toHaveBeenCalled());
  });

  it('keeps the error state when retry load fails again', async () => {
    const getOrder = jest.fn(async () => {
      throw new Error('still offline');
    });
    const view = renderPayment({ getOrder });
    expect(await view.findByText('still offline')).toBeTruthy();
    fireEvent.press(view.getByLabelText(tryAgain));
    await waitFor(() => expect(getOrder).toHaveBeenCalledTimes(2));
    expect(view.getByText('still offline')).toBeTruthy();
  });

  it('lets the customer request confirm while waiting', async () => {
    const confirm = jest.fn(async () => settled);
    const view = renderPayment({
      getOrder: jest.fn(async () => pending),
      confirmPayment: confirm,
    });
    await waitFor(() => expect(CFPaymentGatewayService.doWebPayment).toHaveBeenCalled());
    fireEvent.press(await view.findByLabelText(paymentConfirming));
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(await view.findByText('order-placed')).toBeTruthy();
  });

  it('goes back from the payment header', async () => {
    const view = renderPayment({
      getOrder: jest.fn(async () => pending),
    });
    await waitFor(() => expect(CFPaymentGatewayService.doWebPayment).toHaveBeenCalled());
    fireEvent.press(view.getByLabelText(paymentBack));
  });

  it('confirms from the deep-link listener and ignores a second overlapping confirm', async () => {
    const confirm = jest.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return settled;
    });
    renderPayment({
      getOrder: jest.fn(async () => pending),
      confirmPayment: confirm,
    });
    await waitFor(() => expect(CFPaymentGatewayService.setCallback).toHaveBeenCalled());
    const store = globalThis as { __paymentReturn?: () => void };
    await act(async () => {
      store.__paymentReturn?.();
      store.__paymentReturn?.();
      sdkCallback().onVerify('ord-pay');
    });
    await waitFor(() => expect(confirm).toHaveBeenCalled());
  });

  it('ignores boot results after unmount', async () => {
    let release: (order: CustomerOrder) => void = () => undefined;
    const getOrder = jest.fn(
      () =>
        new Promise<CustomerOrder>((resolve) => {
          release = resolve;
        }),
    );
    const view = renderPayment({ getOrder });
    expect(getOrder).toHaveBeenCalled();
    view.unmount();
    await act(async () => {
      release(pending);
    });
    expect(CFPaymentGatewayService.doWebPayment).not.toHaveBeenCalled();
  });

  it('retries into a settled order without reopening Cashfree', async () => {
    const getOrder = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(settled);
    const view = renderPayment({ getOrder });
    expect(await view.findByText('offline')).toBeTruthy();
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText('order-placed')).toBeTruthy();
  });
});
