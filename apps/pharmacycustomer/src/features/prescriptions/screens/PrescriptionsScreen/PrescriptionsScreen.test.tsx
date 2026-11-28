import { act, fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import { renderWithStore, signedInState, signedOutState } from '../../../../../test/render';
import { ApiError } from '../../../../services/api/problem';
import { createPrescriptionApi } from '../../api/prescription.api';
import {
  openFile,
  prescriptionsEmpty,
  prescriptionsFailed,
  tryAgain,
  uploadAnother,
  viewStatus,
} from '../../utils/copy';
import { PrescriptionsScreen } from './PrescriptionsScreen';

jest.mock('../../api/prescription.api', () => ({
  createPrescriptionApi: jest.fn(),
}));

const Stack = createNativeStackNavigator();
const row = {
  id: 'up',
  customerPhone: '+919800000000',
  fileName: 'rx.pdf',
  contentType: 'application/pdf',
  status: 'approved',
  createdAt: '2026-11-28T10:00:00Z',
  reviewedAt: null,
};

function renderList(api: { list: jest.Mock }, signedIn = true) {
  jest.mocked(createPrescriptionApi).mockReturnValue(api as never);
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Prescriptions" component={PrescriptionsScreen} />
        <Stack.Screen name="PrescriptionDetail" component={() => <Text>opened</Text>} />
        <Stack.Screen name="UploadPrescription" component={() => <Text>upload</Text>} />
      </Stack.Navigator>
    </NavigationContainer>,
    { preloadedState: signedIn ? signedInState() : signedOutState() },
  );
}

describe('PrescriptionsScreen', () => {
  it('lists uploads, opens one, and starts another', async () => {
    const list = jest.fn(async () => [row]);
    const view = renderList({ list });
    expect(await view.findByText('rx.pdf')).toBeTruthy();
    expect(view.getByText('1 prescription on file · latest verified')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    fireEvent.press(view.getByLabelText(openFile));
    expect(view.getByText('opened')).toBeTruthy();
    view.unmount();
    const status = renderList({ list: jest.fn(async () => [row]) });
    fireEvent.press(await status.findByLabelText(viewStatus));
    expect(status.getByText('opened')).toBeTruthy();
    status.unmount();
    const empty = renderList({ list: jest.fn(async () => []) });
    expect(await empty.findByText(prescriptionsEmpty)).toBeTruthy();
    fireEvent.press(empty.getByLabelText(uploadAnother));
    expect(empty.getByText('upload')).toBeTruthy();
  });

  it('shows a failure and ignores a response after leaving', async () => {
    let resolve: (rows: unknown[]) => void = () => undefined;
    const list = jest.fn(
      () =>
        new Promise<unknown[]>((done) => {
          resolve = done;
        }),
    );
    const view = renderList({ list });
    view.unmount();
    await act(async () => {
      resolve([]);
    });
    const failedList = jest
      .fn()
      .mockRejectedValueOnce(new Error('down'))
      .mockRejectedValueOnce(new ApiError(500, 'Error', 'Offline'));
    const failed = renderList({ list: failedList });
    expect(await failed.findByText(prescriptionsFailed)).toBeTruthy();
    fireEvent.press(failed.getByLabelText(tryAgain));
    expect(await failed.findByText('Offline')).toBeTruthy();
    let reject: (error: unknown) => void = () => undefined;
    const late = renderList({
      list: jest.fn(
        () =>
          new Promise((_rows, done) => {
            reject = done;
          }),
      ),
    });
    late.unmount();
    await act(async () => {
      reject(new Error('down'));
    });
    const signedOut = renderList({ list: jest.fn() }, false);
    expect(signedOut.getByText('Sign in to continue')).toBeTruthy();
  });
});
