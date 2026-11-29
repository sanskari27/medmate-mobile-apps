import { act, fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import { renderWithStore, signedInState, signedOutState } from '../../../../../test/render';
import { ApiError } from '../../../../services/api/problem';
import { createRequestApi } from '../../api/request.api';
import {
  addToCart,
  asSoon,
  cancelRequest,
  prescriptionNotSure,
  requestAnother,
  requestCartFailed,
  requestDisclaimer,
  requestsEmpty,
  requestsFailed,
  requestsNav,
  tryAgain,
} from '../../utils/copy';
import { MedicineRequestsScreen } from './MedicineRequestsScreen';

jest.mock('../../api/request.api', () => ({
  createRequestApi: jest.fn(),
}));

const Stack = createNativeStackNavigator();

function Tabs({ route }: { route: { params?: { screen?: string } } }) {
  return <Text>{route.params?.screen === 'Cart' ? 'cart tab' : 'tabs'}</Text>;
}

const row = {
  id: 'rq',
  customerPhone: '+919800000000',
  name: 'Thyronorm',
  qty: 1,
  prescription: 'unsure' as const,
  timing: 'asap' as const,
  neededAt: null,
  status: 'pending' as const,
  createdAt: '2026-11-28T10:00:00Z',
  reviewedAt: null,
};

function renderList(
  api: { list: jest.Mock; cancel?: jest.Mock; addToCart?: jest.Mock },
  signedIn = true,
) {
  jest.mocked(createRequestApi).mockReturnValue({
    cancel: jest.fn(async () => row),
    addToCart: jest.fn(async () => undefined),
    ...api,
  } as never);
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="MedicineRequests" component={MedicineRequestsScreen} />
        <Stack.Screen name="MedicineRequest" component={() => <Text>form</Text>} />
        <Stack.Screen name="Tabs" component={Tabs} />
      </Stack.Navigator>
    </NavigationContainer>,
    { preloadedState: signedIn ? signedInState() : signedOutState() },
  );
}

describe('MedicineRequestsScreen', () => {
  it('lists a request, cancels it, and opens a new one', async () => {
    const cancel = jest.fn(async () => row);
    const view = renderList({
      list: jest.fn(async () => [
        row,
        { ...row, id: 'done', name: 'Metformin', status: 'completed' },
      ]),
      cancel,
    });
    expect(await view.findByText('Metformin × 1')).toBeTruthy();
    expect(view.getByText(requestsNav)).toBeTruthy();
    expect(view.getByText('Request #rq sent')).toBeTruthy();
    expect(view.getAllByText(asSoon).length).toBeGreaterThan(0);
    expect(view.getAllByText(prescriptionNotSure).length).toBeGreaterThan(0);
    expect(view.getByText(requestDisclaimer)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    expect(view.getByText('1 open · 2 in all')).toBeTruthy();
    fireEvent.press(view.getByLabelText(cancelRequest));
    expect(cancel).toHaveBeenCalledWith(expect.any(String), 'rq');
    fireEvent.press(view.getByLabelText(requestAnother));
    expect(view.getByText('form')).toBeTruthy();
  });

  it('shows an empty list, a failure, and a signed-out state', async () => {
    const empty = renderList({ list: jest.fn(async () => []) });
    expect(await empty.findByText(requestsEmpty)).toBeTruthy();
    empty.unmount();
    let resolve: (rows: unknown[]) => void = () => undefined;
    const late = renderList({
      list: jest.fn(
        () =>
          new Promise((done) => {
            resolve = done;
          }),
      ),
    });
    late.unmount();
    await act(async () => {
      resolve([]);
    });
    const expired = renderList({
      list: jest.fn(async () => Promise.reject(new ApiError(401, 'Unauthorized', 'Expired'))),
    });
    expect(await expired.findByText('Expired')).toBeTruthy();
    expired.unmount();
    const failed = renderList({ list: jest.fn(async () => Promise.reject(new Error('down'))) });
    expect(await failed.findByText(requestsFailed)).toBeTruthy();
    const api = jest.mocked(createRequestApi).mock.results.at(-1)?.value as {
      list: jest.Mock;
      cancel: jest.Mock;
    };
    api.list.mockResolvedValueOnce([row]);
    fireEvent.press(failed.getByLabelText(tryAgain));
    expect(await failed.findByLabelText(cancelRequest)).toBeTruthy();
    api.cancel.mockRejectedValueOnce(new Error('nope'));
    fireEvent.press(failed.getByLabelText(cancelRequest));
    expect(await failed.findByText(requestsFailed)).toBeTruthy();
    api.cancel.mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Closed'));
    fireEvent.press(failed.getByLabelText(cancelRequest));
    expect(await failed.findByText('Closed')).toBeTruthy();
    let reject: (error: unknown) => void = () => undefined;
    const lateError = renderList({
      list: jest.fn(
        () =>
          new Promise((_rows, done) => {
            reject = done;
          }),
      ),
    });
    lateError.unmount();
    await act(async () => {
      reject(new Error('down'));
    });
    const doneOnly = renderList({
      list: jest.fn(async () => [{ ...row, status: 'completed' as const }]),
    });
    expect(await doneOnly.findByText('The MedMate team arranged this medicine.')).toBeTruthy();
    expect(doneOnly.queryByText('Request #rq sent')).toBeNull();
    expect(doneOnly.queryByLabelText(cancelRequest)).toBeNull();
    fireEvent.press(doneOnly.getByLabelText(addToCart));
    expect(await doneOnly.findByText('cart tab')).toBeTruthy();
    doneOnly.unmount();
    const cartFailed = renderList({
      list: jest.fn(async () => [{ ...row, status: 'completed' as const }]),
      addToCart: jest.fn(async () => Promise.reject(new Error('full'))),
    });
    fireEvent.press(await cartFailed.findByLabelText(addToCart));
    expect(await cartFailed.findByText(requestCartFailed)).toBeTruthy();
    const cartApi = jest.mocked(createRequestApi).mock.results.at(-1)?.value as {
      addToCart: jest.Mock;
    };
    cartApi.addToCart.mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Cart is full'));
    fireEvent.press(cartFailed.getByLabelText(addToCart));
    expect(await cartFailed.findByText('Cart is full')).toBeTruthy();
    cartFailed.unmount();
    const signedOut = renderList({ list: jest.fn() }, false);
    expect(signedOut.getByText('Sign in to continue')).toBeTruthy();
  });
});
