import { act, fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import { renderWithStore, signedInState, signedOutState } from '../../../../../test/render';
import { ApiError } from '../../../../services/api/problem';
import { createPrescriptionApi } from '../../api/prescription.api';
import { shareSavedFile } from '../../utils/capture';
import {
  addToCart,
  dispenseNote,
  issuedAfterCall,
  openFile,
  pendingNotice,
  sentWhen,
  tryAgain,
  validityNote,
  writtenByDoctor,
} from '../../utils/copy';
import { PrescriptionDetailScreen } from './PrescriptionDetailScreen';

jest.mock('../../api/prescription.api', () => ({
  createPrescriptionApi: jest.fn(),
}));

jest.mock('../../utils/capture', () => ({
  shareSavedFile: jest.fn(async () => undefined),
  takePrescriptionPhoto: jest.fn(),
  pickPrescriptionDocument: jest.fn(),
}));

const Stack = createNativeStackNavigator();

function Tabs({ route }: { route: { params?: { screen?: string } } }) {
  return <Text>{route.params?.screen === 'Cart' ? 'cart tab' : 'tabs'}</Text>;
}

const pending = {
  id: 'up',
  accountId: 'acct',
  customerPhone: '+919800000000',
  fileName: 'rx.pdf',
  contentType: 'application/pdf',
  status: 'pending' as const,
  createdAt: '2026-11-28T10:00:00Z',
  reviewedAt: null,
  rejectionReason: null,
  lines: [],
};

function renderDetail(api: Record<string, jest.Mock>, signedIn = true) {
  jest.mocked(createPrescriptionApi).mockReturnValue(api as never);
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name="PrescriptionDetail"
          component={PrescriptionDetailScreen}
          initialParams={{ uploadId: 'up' }}
        />
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Product">
          {({ navigation }) => <Text onPress={() => navigation.goBack()}>product-screen</Text>}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    { preloadedState: signedIn ? signedInState() : signedOutState() },
  );
}

describe('PrescriptionDetailScreen', () => {
  it('opens the file and adds an approved prescription to the cart', async () => {
    const approved = {
      ...pending,
      status: 'approved' as const,
      reviewedAt: '2026-11-28T12:00:00Z',
      lines: [
        { productId: 'IN1', name: 'Crocin', qty: 2 },
        { productId: 'IN2', name: 'Telma-R 5 Tablet', qty: 1 },
      ],
    };
    const file = jest.fn(async () => ({
      body: new ArrayBuffer(0),
      contentType: 'application/pdf',
    }));
    const add = jest.fn(async () => undefined);
    const view = renderDetail({ read: jest.fn(async () => approved), file, addToCart: add });
    expect(await view.findByText('Crocin · 2')).toBeTruthy();
    expect(view.getByText('Telma-R 5 Tablet')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Crocin · 2'));
    expect(await view.findByText('product-screen')).toBeTruthy();
    fireEvent.press(view.getByText('product-screen'));
    expect(await view.findByText('2 medicines covered')).toBeTruthy();
    expect(view.getByText(issuedAfterCall)).toBeTruthy();
    expect(view.getByText('Your prescription is verified')).toBeTruthy();
    expect(view.getByText('#u')).toBeTruthy();
    expect(view.getAllByText(writtenByDoctor)).toHaveLength(2);
    expect(view.getByText(validityNote)).toBeTruthy();
    expect(view.getByText(dispenseNote)).toBeTruthy();
    expect(view.getByText(sentWhen('2026-11-28T12:00:00Z'))).toBeTruthy();
    fireEvent.press(view.getByLabelText(openFile));
    await act(async () => undefined);
    expect(shareSavedFile).toHaveBeenCalled();
    fireEvent.press(view.getByLabelText(addToCart));
    expect(add).toHaveBeenCalledWith(expect.any(String), 'up');
    expect(await view.findByText('cart tab')).toBeTruthy();
  });

  it('shows rejection, a failed read, and a failed file open', async () => {
    const rejected = { ...pending, status: 'rejected' as const, rejectionReason: 'Blurry' };
    const file = jest.fn(async () => Promise.reject(new ApiError(400, 'Bad request', 'Missing')));
    const view = renderDetail({ read: jest.fn(async () => rejected), file, addToCart: jest.fn() });
    expect(await view.findByText('Blurry')).toBeTruthy();
    expect(view.getByText('Your prescription was rejected')).toBeTruthy();
    view.unmount();

    const pendingView = renderDetail({
      read: jest.fn(async () => pending),
      file: jest.fn(),
      addToCart: jest.fn(),
    });
    expect(await pendingView.findByText(pendingNotice)).toBeTruthy();
    expect(pendingView.getByText('Your prescription is under review')).toBeTruthy();
    expect(pendingView.queryByLabelText(addToCart)).toBeNull();
    fireEvent.press(pendingView.getByLabelText('Back'));
    pendingView.unmount();

    const opened = renderDetail({
      read: jest.fn(async () => rejected),
      file,
      addToCart: jest.fn(),
    });
    fireEvent.press(await opened.findByLabelText(openFile));
    expect(await opened.findByText('Missing')).toBeTruthy();
    file.mockRejectedValueOnce(new Error('down'));
    fireEvent.press(opened.getByLabelText(openFile));
    expect(await opened.findByText('File could not be opened')).toBeTruthy();
    opened.unmount();

    let resolve: (value: unknown) => void = () => undefined;
    const late = renderDetail({
      read: jest.fn(
        () =>
          new Promise((done) => {
            resolve = done;
          }),
      ),
      file: jest.fn(),
      addToCart: jest.fn(),
    });
    late.unmount();
    await act(async () => {
      resolve(pending);
    });

    let reject: (error: unknown) => void = () => undefined;
    const lateError = renderDetail({
      read: jest.fn(
        () =>
          new Promise((_value, done) => {
            reject = done;
          }),
      ),
      file: jest.fn(),
      addToCart: jest.fn(),
    });
    lateError.unmount();
    await act(async () => {
      reject(new Error('down'));
    });

    const failed = renderDetail({
      read: jest.fn(async () => Promise.reject(new Error('down'))),
      file: jest.fn(),
      addToCart: jest.fn(),
    });
    expect(await failed.findByText('Prescriptions could not be loaded')).toBeTruthy();
    const api = jest.mocked(createPrescriptionApi).mock.results.at(-1)?.value as {
      read: jest.Mock;
    };
    api.read.mockRejectedValueOnce(new ApiError(500, 'Error', 'Offline'));
    fireEvent.press(failed.getByLabelText(tryAgain));
    expect(await failed.findByText('Offline')).toBeTruthy();

    const cart = renderDetail({
      read: jest.fn(async () => ({ ...pending, status: 'approved', lines: [] })),
      file: jest.fn(),
      addToCart: jest.fn(async () => Promise.reject(new Error('full'))),
    });
    fireEvent.press(await cart.findByLabelText(addToCart));
    expect(await cart.findByText('Medicines could not be added')).toBeTruthy();
    const cartApi = jest.mocked(createPrescriptionApi).mock.results.at(-1)?.value as {
      addToCart: jest.Mock;
    };
    cartApi.addToCart.mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Not approved'));
    fireEvent.press(cart.getByLabelText(addToCart));
    expect(await cart.findByText('Not approved')).toBeTruthy();

    const signedOut = renderDetail(
      { read: jest.fn(), file: jest.fn(), addToCart: jest.fn() },
      false,
    );
    expect(signedOut.getByText('Sign in to continue')).toBeTruthy();
  });
});
