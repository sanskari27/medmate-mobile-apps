import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import { renderWithStore, signedInState, signedOutState } from '../../../../../test/render';
import { emptyCartDetail } from '../../../home/utils/cart-detail';
import { ApiError } from '../../../../services/api/problem';
import { createPrescriptionApi } from '../../api/prescription.api';
import { pickPrescriptionDocument, takePrescriptionPhoto } from '../../utils/capture';
import {
  addPrescription,
  attachFailed,
  attachToCart,
  chooseFile,
  consultLink,
  sendPrescription,
  takePhoto,
  uploadFile,
} from '../../utils/copy';
import {
  attachPrompt,
  medicineDetails,
  medicineName,
  uploadOwn,
} from '../../../requests/utils/copy';
import { MedicineRequestScreen } from '../../../requests/screens/MedicineRequestScreen/MedicineRequestScreen';
import { UploadPrescriptionScreen } from './UploadPrescriptionScreen';

jest.mock('../../api/prescription.api', () => ({
  createPrescriptionApi: jest.fn(),
}));

jest.mock('../../utils/capture', () => ({
  takePrescriptionPhoto: jest.fn(async () => null),
  pickPrescriptionDocument: jest.fn(async () => null),
  shareSavedFile: jest.fn(),
}));

const Stack = createNativeStackNavigator();

function renderUpload(
  signedIn = true,
  initialParams?: { purpose?: 'cart' | 'request' | 'library' },
  homeApi?: { attachPrescription?: jest.Mock },
) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name="UploadPrescription"
          component={UploadPrescriptionScreen}
          initialParams={initialParams}
        />
        <Stack.Screen name="PrescriptionDetail" component={() => <Text>detail</Text>} />
        <Stack.Screen name="Tabs" component={() => <Text>cart-tab</Text>} />
        <Stack.Screen name="MedicineRequest" component={() => <Text>request-form</Text>} />
      </Stack.Navigator>
    </NavigationContainer>,
    {
      preloadedState: signedIn ? signedInState() : signedOutState(),
      homeApi: homeApi as never,
    },
  );
}

const file = { uri: 'file://rx', name: 'rx.pdf', type: 'application/pdf', size: 4 };

describe('UploadPrescriptionScreen', () => {
  it('sends a chosen file and reports problems', async () => {
    const upload = jest.fn(async () => ({ id: 'up' }));
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(takePrescriptionPhoto).mockResolvedValueOnce(null);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({
      uri: 'file://note',
      name: 'note.txt',
      type: 'text/plain',
      size: 4,
    });
    const view = renderUpload();
    fireEvent.press(view.getByLabelText(consultLink));
    fireEvent.press(view.getByLabelText(takePhoto));
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByText('Prescription must be a PDF or image')).toBeTruthy();
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce(file);
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByText('rx.pdf')).toBeTruthy();
    upload.mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Too large'));
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText('Too large')).toBeTruthy();
    upload.mockRejectedValueOnce(new Error('down'));
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText('Prescription could not be sent')).toBeTruthy();
    upload.mockResolvedValueOnce({ id: 'up' });
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText('detail')).toBeTruthy();
  });

  it('asks for a file and for a signed-in customer', async () => {
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload: jest.fn() } as never);
    const signedOut = renderUpload(false);
    fireEvent.press(signedOut.getByLabelText(sendPrescription));
    expect(await signedOut.findByText('Sign in to continue')).toBeTruthy();
    signedOut.unmount();
    const view = renderUpload();
    expect(view.getByText(addPrescription)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText(chooseFile)).toBeTruthy();
    await act(async () => undefined);
  });

  it('attaches an upload to the cart and returns', async () => {
    const upload = jest.fn(async () => ({ id: 'rx-9' }));
    const attachPrescription = jest.fn(async () => ({
      ...emptyCartDetail,
      prescriptionUploadId: 'rx-9',
    }));
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce(file);
    const view = renderUpload(true, { purpose: 'cart' }, { attachPrescription });
    expect(view.getByLabelText(attachToCart)).toBeTruthy();
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByText('rx.pdf')).toBeTruthy();
    fireEvent.press(view.getByLabelText(attachToCart));
    await waitFor(() => expect(attachPrescription).toHaveBeenCalledWith('access', 'rx-9'));
    expect(await view.findByText('cart-tab')).toBeTruthy();
  });

  it('reports cart attach failures', async () => {
    const upload = jest.fn(async () => ({ id: 'rx-9' }));
    const attachPrescription = jest.fn(async () => {
      throw new Error(attachFailed);
    });
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce(file);
    const view = renderUpload(true, { purpose: 'cart' }, { attachPrescription });
    fireEvent.press(view.getByLabelText(uploadFile));
    await view.findByText('rx.pdf');
    fireEvent.press(view.getByLabelText(attachToCart));
    expect(await view.findByText(attachFailed)).toBeTruthy();
  });

  it('returns a new upload to the medicine request form', async () => {
    const upload = jest.fn(async () => ({ id: 'rx-req' }));
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce(file);
    const view = renderUpload(true, { purpose: 'request' });
    fireEvent.press(view.getByLabelText(uploadFile));
    await view.findByText('rx.pdf');
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText('request-form')).toBeTruthy();
  });

  it('keeps the request form when the upload is attached', async () => {
    const upload = jest.fn(async () => ({ id: 'rx-req' }));
    const list = jest.fn(async () => [
      {
        id: 'rx-req',
        customerPhone: '+919800000000',
        fileName: 'rx.pdf',
        contentType: 'application/pdf',
        status: 'pending' as const,
        createdAt: '2026-11-28T10:00:00Z',
        reviewedAt: null,
      },
    ]);
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload, list } as never);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce(file);
    const view = renderWithStore(
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="MedicineRequest" component={MedicineRequestScreen} />
          <Stack.Screen name="UploadPrescription" component={UploadPrescriptionScreen} />
        </Stack.Navigator>
      </NavigationContainer>,
      { preloadedState: signedInState() },
    );
    fireEvent.changeText(view.getByLabelText(medicineName), 'Thyronorm');
    fireEvent.changeText(view.getByLabelText(medicineDetails), '50 mcg');
    fireEvent.press(view.getByLabelText('+'));
    fireEvent.press(view.getByLabelText(attachPrompt));
    fireEvent.press(view.getByLabelText(uploadOwn));
    fireEvent.press(view.getByLabelText(uploadFile));
    await view.findByText('rx.pdf');
    fireEvent.press(view.getByLabelText(sendPrescription));
    await waitFor(() => {
      const names = view.getAllByLabelText(medicineName);
      expect(names).toHaveLength(1);
      expect(names[0].props.value).toBe('Thyronorm');
    });
    expect(view.getByLabelText(medicineDetails).props.value).toBe('50 mcg');
    expect(view.getByText('2')).toBeTruthy();
    expect(view.getByLabelText('rx.pdf').props.accessibilityState?.selected).toBe(true);
  });
});
