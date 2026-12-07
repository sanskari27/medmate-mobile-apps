import * as ImagePicker from 'expo-image-picker';
import { act, fireEvent, render, type RenderResult } from '@testing-library/react-native';

import { publishPaymentCollected, resetOrderRefresh } from '../../../../services/push/target';
import {
  handoverCheckPhoto,
  orderTrackingOtp,
  orderTrackingPaymentQr,
  orderTrackingPaymentSuccess,
  orderTrackingReceiver,
  orderTrackingReceiverFamily,
  orderTrackingReceiverName,
  orderTrackingTake,
} from '../../utils/copy';
import { HandoverStop } from './HandoverStop';
import { emptyDrop, type PharmacyTrip } from './trip';

jest.mock('expo-image-picker', () => ({
  CameraType: { front: 'front', back: 'back' },
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchCameraAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: 'file://hand.jpg', base64: 'AQID' }],
  })),
}));

const orderId = '00000000-0000-4000-8000-0000000000ab';

const trip: PharmacyTrip = {
  orderId,
  status: 'RIDER_ARRIVED_CUSTOMER',
  deliveryType: 'INSTANT',
  paymentMethod: 'COD',
  payable: '486.00',
  itemCount: 1,
  parcelCount: 1,
  requiresPrescription: false,
  pharmacy: {
    name: 'HealthFirst Chemist',
    phone: null,
    address: '16th Main',
    latitude: null,
    longitude: null,
  },
  drop: emptyDrop,
};

async function reachPayment(view: RenderResult): Promise<void> {
  fireEvent.changeText(view.getByLabelText(orderTrackingOtp), '4821');
  expect(await view.findByText(orderTrackingReceiver)).toBeTruthy();
  fireEvent.press(view.getByRole('tab', { name: orderTrackingReceiverFamily }));
  fireEvent.changeText(view.getByLabelText(orderTrackingReceiverName), 'Meera Nair');
  fireEvent.press(view.getByLabelText(handoverCheckPhoto));
  fireEvent.press(view.getByLabelText(orderTrackingTake));
  await act(async () => undefined);
}

describe('UPI collection at the door', () => {
  afterEach(() => {
    resetOrderRefresh();
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://hand.jpg', base64: 'AQID' }],
    } as never);
  });

  it('shows the QR, then payment successful when the push arrives', async () => {
    const collect = jest
      .fn()
      .mockResolvedValueOnce({ status: 'PENDING', qrcode: 'data:image/png;base64,abc' })
      .mockResolvedValue({ status: 'PAID', qrcode: null });
    const view = render(
      <HandoverStop
        trip={trip}
        onOpen={() => undefined}
        onProblem={() => undefined}
        onNotice={() => undefined}
        onVerify={async () => undefined}
        onDeliver={async () => undefined}
        onCollect={collect}
      />,
    );
    await reachPayment(view);
    expect(await view.findByLabelText(orderTrackingPaymentQr)).toBeTruthy();
    expect(collect).toHaveBeenCalledTimes(1);
    await act(async () => {
      publishPaymentCollected(orderId);
    });
    expect(await view.findByText(orderTrackingPaymentSuccess)).toBeTruthy();
    expect(collect).toHaveBeenCalledTimes(2);
    expect(view.queryByLabelText(orderTrackingPaymentQr)).toBeNull();
  });

  it('shows a notice when the QR cannot be opened', async () => {
    const notice = jest.fn();
    const view = render(
      <HandoverStop
        trip={trip}
        onOpen={() => undefined}
        onProblem={() => undefined}
        onNotice={notice}
        onVerify={async () => undefined}
        onDeliver={async () => undefined}
        onCollect={async () => {
          throw new Error('offline');
        }}
      />,
    );
    await reachPayment(view);
    expect(notice).toHaveBeenCalledWith('offline');
  });
});
