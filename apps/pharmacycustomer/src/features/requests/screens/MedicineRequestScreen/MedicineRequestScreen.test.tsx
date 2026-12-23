import { act, fireEvent, within } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { KeyboardAvoidingView, Modal, Text } from 'react-native';

import { addressFixture } from '../../../../../test/address-fixture';
import { renderWithStore, signedInState, signedOutState } from '../../../../../test/render';
import { initialAddressState } from '../../../address/store/address.slice';
import { ApiError } from '../../../../services/api/problem';
import { createPrescriptionApi } from '../../../prescriptions/api/prescription.api';
import { createRequestApi } from '../../api/request.api';
import {
  asSoon,
  attachEmpty,
  attachFailed,
  attachLoading,
  attachMethodTitle,
  attachNone,
  attachPrompt,
  attachSignedOut,
  changeAddress,
  changePhone,
  decreaseQuantity,
  increaseQuantity,
  medicineDetails,
  medicineName,
  noteLabel,
  phoneLabel,
  pickSent,
  prescriptionNo,
  prescriptionYes,
  scheduleLater,
  sendRequest,
  tryAgain,
  uploadOwn,
} from '../../utils/copy';
import { MedicineRequestScreen } from './MedicineRequestScreen';

jest.mock('../../api/request.api', () => ({
  createRequestApi: jest.fn(),
}));

jest.mock('../../../prescriptions/api/prescription.api', () => ({
  createPrescriptionApi: jest.fn(),
}));

const Stack = createNativeStackNavigator();

function renderForm(
  create: jest.Mock,
  signedIn = true,
  address = true,
  list: jest.Mock = jest.fn(async () => [
    {
      id: 'up',
      customerPhone: '+919800000000',
      fileName: 'rx.pdf',
      contentType: 'application/pdf',
      status: 'pending',
      createdAt: '2026-11-28T10:00:00Z',
      reviewedAt: null,
    },
  ]),
  initialParams?: { prescriptionUploadId?: string },
) {
  jest.mocked(createRequestApi).mockReturnValue({ create } as never);
  jest.mocked(createPrescriptionApi).mockReturnValue({ list } as never);
  const state = signedIn ? signedInState() : signedOutState();
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name="MedicineRequest"
          component={MedicineRequestScreen}
          initialParams={initialParams}
        />
        <Stack.Screen name="MedicineRequests" component={() => <Text>sent</Text>} />
        <Stack.Screen name="UploadPrescription" component={() => <Text>upload</Text>} />
      </Stack.Navigator>
    </NavigationContainer>,
    {
      preloadedState: {
        ...state,
        address: address
          ? { ...initialAddressState, items: [addressFixture({ selected: true })] }
          : state.address,
      },
    },
  );
}

describe('MedicineRequestScreen', () => {
  it('sends a scheduled request and reports problems', async () => {
    const create = jest.fn(async () => ({ id: 'rq' }));
    const view = renderForm(create, true, false);
    fireEvent.press(view.getByLabelText(sendRequest));
    expect(await view.findByText('Enter the medicine name')).toBeTruthy();
    expect(view.getAllByText('Choose a delivery address').length).toBeGreaterThan(1);
    fireEvent.changeText(view.getByLabelText(medicineName), 'Thyronorm');
    fireEvent.changeText(view.getByLabelText(medicineDetails), 'a'.repeat(241));
    fireEvent.press(view.getByLabelText(scheduleLater));
    fireEvent.press(view.getByLabelText('Pick date'));
    fireEvent.changeText(view.getByLabelText(noteLabel), 'a'.repeat(501));
    fireEvent.press(view.getByLabelText(sendRequest));
    expect(view.getByText('Strength or pack details are too long')).toBeTruthy();
    expect(view.getByText('Choose a later delivery time')).toBeTruthy();
    expect(view.getByText('Note is too long')).toBeTruthy();
    fireEvent.press(view.getByLabelText(changePhone));
    fireEvent.changeText(view.getByLabelText(phoneLabel), '123');
    fireEvent.press(view.getByLabelText(sendRequest));
    expect(view.getByText('Enter an Indian mobile number')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(medicineDetails), '50 mcg');
    fireEvent.press(view.getByLabelText(asSoon));
    fireEvent.changeText(view.getByLabelText(phoneLabel), '9845012345');
    fireEvent.changeText(view.getByLabelText(noteLabel), '');
    fireEvent.changeText(view.getByLabelText(medicineName), 'a'.repeat(121));
    fireEvent.press(view.getByLabelText(sendRequest));
    expect(view.getByText('Medicine name is too long')).toBeTruthy();
    fireEvent.changeText(view.getByLabelText(medicineName), 'Thyronorm');
    fireEvent.press(view.getByLabelText(decreaseQuantity));
    fireEvent.press(view.getByLabelText(increaseQuantity));
    fireEvent.press(view.getByLabelText(prescriptionYes));
    fireEvent.press(view.getByLabelText(attachPrompt));
    fireEvent.press(view.getByLabelText(pickSent));
    fireEvent.press(view.getByLabelText('Back to choices'));
    expect(view.getByText(attachMethodTitle)).toBeTruthy();
    fireEvent.press(view.getByLabelText(pickSent));
    fireEvent.press(await view.findByLabelText('rx.pdf'));
    fireEvent.press(view.getByLabelText('rx.pdf'));
    fireEvent.press(view.getByLabelText(pickSent));
    fireEvent.press(view.getByLabelText(attachNone));
    fireEvent.press(view.getByLabelText(attachPrompt));
    fireEvent.press(view.getByLabelText('Dismiss dialog'));
    expect(view.queryByText(attachMethodTitle)).toBeNull();
    fireEvent.press(view.getByLabelText(attachPrompt));
    fireEvent(view.UNSAFE_getByType(Modal), 'requestClose');
    expect(view.queryByText(attachMethodTitle)).toBeNull();
    fireEvent.press(view.getByLabelText(prescriptionNo));
    expect(view.queryByLabelText(attachPrompt)).toBeNull();
    fireEvent.press(view.getByLabelText(prescriptionYes));
    fireEvent.press(view.getByLabelText(attachPrompt));
    fireEvent.press(view.getByLabelText('Close'));
    expect(view.queryByText(attachMethodTitle)).toBeNull();
    fireEvent.press(view.getByLabelText(attachPrompt));
    fireEvent.press(view.getByLabelText(uploadOwn));
    expect(view.getByText('upload')).toBeTruthy();
    view.unmount();

    const again = renderForm(create);
    fireEvent.changeText(again.getByLabelText(medicineName), 'Thyronorm');
    fireEvent.press(again.getByLabelText(scheduleLater));
    fireEvent.press(again.getByLabelText('Pick date'));
    fireEvent.press(again.getByLabelText('Clear date'));
    fireEvent.press(again.getByLabelText(asSoon));
    fireEvent.press(again.getByLabelText(changeAddress));
    fireEvent.press(again.getByLabelText(changePhone));
    fireEvent.changeText(again.getByLabelText(phoneLabel), '9845012345');
    fireEvent.press(again.getByLabelText(sendRequest));
    expect(await again.findByText('sent')).toBeTruthy();
  });

  it('shows a send failure and a signed-out customer', async () => {
    const create = jest.fn(async () => Promise.reject(new Error('down')));
    const view = renderForm(create);
    fireEvent.changeText(view.getByLabelText(medicineName), 'Thyronorm');
    fireEvent.press(view.getByLabelText(sendRequest));
    expect(await view.findByText('Request could not be sent')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    create.mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Later'));
    fireEvent.press(view.getByLabelText(sendRequest));
    expect(await view.findByText('Later')).toBeTruthy();
    const signedOut = renderForm(jest.fn(), false, false);
    fireEvent.press(signedOut.getByLabelText(sendRequest));
    expect(await signedOut.findByText('Sign in to continue')).toBeTruthy();
    expect(signedOut.getByText(attachSignedOut)).toBeTruthy();
    fireEvent.press(signedOut.getByLabelText(attachPrompt));
    fireEvent.press(signedOut.getByLabelText(pickSent));
    expect(signedOut.getByText(attachSignedOut)).toBeTruthy();
    const empty = renderForm(
      jest.fn(),
      true,
      true,
      jest.fn(async () => []),
    );
    fireEvent.press(empty.getByLabelText(attachPrompt));
    fireEvent.press(empty.getByLabelText(pickSent));
    expect(await empty.findByText(attachEmpty)).toBeTruthy();
    const failedList = renderForm(
      jest.fn(),
      true,
      true,
      jest.fn(async () => Promise.reject(new ApiError(500, 'Error', 'No list'))),
    );
    fireEvent.press(failedList.getByLabelText(attachPrompt));
    fireEvent.press(failedList.getByLabelText(pickSent));
    expect(await failedList.findByText('No list')).toBeTruthy();
    fireEvent.press(failedList.getByLabelText(tryAgain));
    expect(await failedList.findByText('No list')).toBeTruthy();
    const generic = renderForm(
      jest.fn(),
      true,
      true,
      jest.fn(async () => Promise.reject(new Error('down'))),
    );
    fireEvent.press(generic.getByLabelText(attachPrompt));
    fireEvent.press(generic.getByLabelText(pickSent));
    expect(await generic.findByText(attachFailed)).toBeTruthy();
    let resolve: (rows: unknown[]) => void = () => undefined;
    const late = renderForm(
      jest.fn(),
      true,
      true,
      jest.fn(
        () =>
          new Promise((done) => {
            resolve = done;
          }),
      ),
    );
    fireEvent.press(late.getByLabelText(attachPrompt));
    fireEvent.press(late.getByLabelText(pickSent));
    expect(late.getByLabelText(attachLoading)).toBeTruthy();
    late.unmount();
    await act(async () => {
      resolve([]);
    });
    let reject: (error: unknown) => void = () => undefined;
    const lateError = renderForm(
      jest.fn(),
      true,
      true,
      jest.fn(
        () =>
          new Promise((_rows, done) => {
            reject = done;
          }),
      ),
    );
    lateError.unmount();
    await act(async () => {
      reject(new Error('down'));
    });
  });

  it('selects a prescription returned from upload', async () => {
    const create = jest.fn(async () => ({ id: 'rq' }));
    const view = renderForm(create, true, true, undefined, { prescriptionUploadId: 'up' });
    expect(await view.findByLabelText('rx.pdf')).toBeTruthy();
    expect(view.getByLabelText('rx.pdf').props.accessibilityState?.selected).toBe(true);
  });

  it('lifts the send button with the keyboard', () => {
    const view = renderForm(jest.fn());
    const lifted = view.UNSAFE_getByType(KeyboardAvoidingView);
    expect(lifted.props.behavior).toBe('padding');
    expect(within(lifted).getByLabelText(sendRequest)).toBeTruthy();
  });
});
