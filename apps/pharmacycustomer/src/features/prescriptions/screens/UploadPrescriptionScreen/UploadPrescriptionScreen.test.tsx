import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

import { bottomPadding, mockBottomInset } from '../../../../../test/insets';
import { renderWithStore, signedInState, signedOutState } from '../../../../../test/render';
import { emptyCartDetail } from '../../../home/utils/cart-detail';
import { ApiError } from '../../../../services/api/problem';
import { createPrescriptionApi } from '../../api/prescription.api';
import { pickPrescriptionDocument, takePrescriptionPhoto } from '../../utils/capture';
import {
  addMemberChip,
  addPage,
  addPrescription,
  attachFailed,
  attachToCart,
  cameraDenied,
  chooseFile,
  consultLink,
  sendPrescription,
  takePhoto,
  uploadFile,
  whoFor,
} from '../../utils/copy';
import { youTag } from '../../../care/utils/copy';
import {
  attachPrompt,
  medicineDetails,
  medicineName,
  uploadOwn,
} from '../../../requests/utils/copy';
import { MedicineRequestScreen } from '../../../requests/screens/MedicineRequestScreen/MedicineRequestScreen';
import { UploadPrescriptionScreen } from './UploadPrescriptionScreen';
import { doctorCallQuestion } from '../../../profile/utils/copy';

jest.mock('../../api/prescription.api', () => ({
  createPrescriptionApi: jest.fn(),
}));

jest.mock('../../utils/capture', () => ({
  takePrescriptionPhoto: jest.fn(async () => ({ kind: 'cancelled' })),
  pickPrescriptionDocument: jest.fn(async () => ({ kind: 'cancelled' })),
  readFileBytes: jest.fn(async () => new Uint8Array([0xff, 0xd8, 0xff])),
  writeCacheFile: jest.fn(async () => 'file://cache/prescription.pdf'),
}));

const Stack = createNativeStackNavigator();

function renderUpload(
  signedIn = true,
  initialParams?: { purpose?: 'cart' | 'request' | 'library' },
  homeApi?: { attachPrescription?: jest.Mock },
  family?: { id: string; displayName: string; relation: string }[],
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
        <Stack.Screen name="Cart" component={() => <Text>cart-page</Text>} />
        <Stack.Screen name="Help">
          {({ navigation, route }) => (
            <Text onPress={() => navigation.goBack()}>
              {(route.params as { question: string }).question}
            </Text>
          )}
        </Stack.Screen>
        <Stack.Screen name="MedicineRequest" component={() => <Text>request-form</Text>} />
        <Stack.Screen name="FamilyMember" component={() => <Text>add-member</Text>} />
      </Stack.Navigator>
    </NavigationContainer>,
    {
      preloadedState: signedIn ? signedInState() : signedOutState(),
      homeApi: homeApi as never,
      careApi: family
        ? ({
            family: jest.fn(async () => ({
              today: '2026-11-30',
              members: family.map((member) => ({
                ...member,
                ageYears: 34,
                birthday: null,
                conditions: [],
                allergies: [],
                mobile: null,
                consent: true,
                medicineCount: 0,
                dosesTakenToday: 0,
                dosesToday: 0,
              })),
            })),
          } as never)
        : undefined,
    },
  );
}

const file = { uri: 'file://rx', name: 'rx.pdf', type: 'application/pdf', size: 4 };
const photo = { uri: 'file://rx.jpg', name: 'rx.jpg', type: 'image/jpeg', size: 4 };
const photo2 = { uri: 'file://rx2.jpg', name: 'rx2.jpg', type: 'image/jpeg', size: 4 };
const jpeg =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

describe('UploadPrescriptionScreen', () => {
  it('sends a chosen file and reports problems', async () => {
    const upload = jest.fn(async () => ({ id: 'up' }));
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(takePrescriptionPhoto).mockResolvedValueOnce({ kind: 'denied' });
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({
      kind: 'files',
      files: [
        {
          uri: 'file://note',
          name: 'note.txt',
          type: 'text/plain',
          size: 4,
        },
      ],
    });
    const view = renderUpload();
    fireEvent.press(view.getByLabelText(consultLink));
    fireEvent.press(await view.findByText(doctorCallQuestion));
    fireEvent.press(view.getByLabelText(takePhoto));
    expect(await view.findByText(cameraDenied)).toBeTruthy();
    jest.mocked(takePrescriptionPhoto).mockResolvedValueOnce({
      kind: 'file',
      file: { uri: 'file://shot.jpg', name: 'shot.jpg', type: 'image/jpeg', size: 4 },
    });
    fireEvent.press(view.getByLabelText(takePhoto));
    expect(await view.findByLabelText('shot.jpg')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Remove shot.jpg'));
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByText('Prescription must be a PDF or image')).toBeTruthy();
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({ kind: 'files', files: [file] });
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByText('rx.pdf')).toBeTruthy();
    upload.mockRejectedValueOnce(new ApiError(400, 'Bad request', 'Too large'));
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText('Too large')).toBeTruthy();
    upload.mockRejectedValueOnce(new Error('down'));
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText('down')).toBeTruthy();
    upload.mockRejectedValueOnce('nope');
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText('Prescription could not be sent')).toBeTruthy();
    upload.mockResolvedValueOnce({ id: 'up' });
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText('detail')).toBeTruthy();
    expect(upload).toHaveBeenCalledWith(
      'access',
      [expect.objectContaining({ name: 'You - rx.pdf' })],
      'self',
    );
  });

  it('asks for a file and for a signed-in customer', async () => {
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload: jest.fn() } as never);
    const signedOut = renderUpload(false);
    fireEvent.press(signedOut.getByLabelText(sendPrescription));
    expect(await signedOut.findByText('Sign in to continue')).toBeTruthy();
    signedOut.unmount();
    const view = renderUpload();
    expect(view.getByText(addPrescription)).toBeTruthy();
    expect(view.getByText(whoFor)).toBeTruthy();
    fireEvent.press(view.getByLabelText('Back'));
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText(chooseFile)).toBeTruthy();
    await act(async () => undefined);
  });

  it('adds pages, removes one, and names a family member', async () => {
    const upload = jest.fn(async () => ({ id: 'up' }));
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(FileSystem.readAsStringAsync).mockResolvedValue(jpeg);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({ kind: 'files', files: [photo] });
    const view = renderUpload(true, undefined, undefined, [
      { id: 'self', displayName: 'Priya', relation: 'self' },
      { id: 'amma', displayName: 'Amma', relation: 'mother' },
    ]);
    expect(await view.findByLabelText('Amma')).toBeTruthy();
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByLabelText('rx.jpg')).toBeTruthy();
    expect(view.getByLabelText(uploadFile)).toBeTruthy();
    expect(view.getByLabelText(takePhoto)).toBeTruthy();
    fireEvent.press(view.getByLabelText(addPage));
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({
      kind: 'files',
      files: [{ uri: 'file://scan.pdf', name: 'scan.pdf', type: 'application/pdf', size: 4 }],
    });
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByText('scan.pdf')).toBeTruthy();
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({
      kind: 'files',
      files: [
        {
          uri: 'file://page2.jpg',
          name: 'page2.jpg',
          type: 'application/octet-stream',
          size: 4,
        },
      ],
    });
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByLabelText('page2.jpg')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Remove page2.jpg'));
    fireEvent.press(view.getByLabelText(addPage));
    jest.mocked(pickPrescriptionDocument).mockRejectedValueOnce(new Error('picker'));
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByText('File could not be opened')).toBeTruthy();
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({ kind: 'files', files: [photo2] });
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByLabelText('rx2.jpg')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Remove rx2.jpg'));
    expect(view.queryByLabelText('rx2.jpg')).toBeNull();
    fireEvent.press(view.getByLabelText(addPage));
    jest.mocked(takePrescriptionPhoto).mockResolvedValueOnce({ kind: 'cancelled' });
    fireEvent.press(view.getByLabelText(takePhoto));
    fireEvent.press(view.getByLabelText('Amma'));
    fireEvent.press(view.getByLabelText(addMemberChip));
    expect(await view.findByText('add-member')).toBeTruthy();
    view.unmount();

    const send = renderUpload(true, undefined, undefined, [
      { id: 'amma', displayName: 'Amma', relation: 'mother' },
    ]);
    expect(await send.findByLabelText('Amma')).toBeTruthy();
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({ kind: 'files', files: [photo] });
    fireEvent.press(send.getByLabelText(uploadFile));
    await send.findByLabelText('rx.jpg');
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({ kind: 'files', files: [photo2] });
    fireEvent.press(send.getByLabelText(addPage));
    await send.findByLabelText('rx2.jpg');
    fireEvent.press(send.getByLabelText(sendPrescription));
    expect(await send.findByText('detail')).toBeTruthy();
    expect(upload).toHaveBeenCalledWith(
      'access',
      [
        expect.objectContaining({ name: 'Amma - rx.jpg' }),
        expect.objectContaining({ name: 'Amma - rx2.jpg' }),
      ],
      'amma',
    );
  });

  it('sends a photo and a PDF together', async () => {
    const upload = jest.fn(async () => ({ id: 'up' }));
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({
      kind: 'files',
      files: [
        { uri: 'file://a.png', name: 'a.png', type: 'image/png', size: 4 },
        { uri: 'file://b.pdf', name: 'b.pdf', type: 'application/pdf', size: 4 },
      ],
    });
    const view = renderUpload();
    fireEvent.press(view.getByLabelText(uploadFile));
    await view.findByLabelText('a.png');
    expect(view.getByText('b.pdf')).toBeTruthy();
    fireEvent.press(view.getByLabelText(sendPrescription));
    expect(await view.findByText('detail')).toBeTruthy();
    expect(upload).toHaveBeenCalledWith(
      'access',
      [
        expect.objectContaining({ name: 'You - a.png' }),
        expect.objectContaining({ name: 'You - b.pdf' }),
      ],
      'self',
    );
  });

  it('attaches an upload to the cart and returns', async () => {
    const upload = jest.fn(async () => ({ id: 'rx-9' }));
    const attachPrescription = jest.fn(async () => ({
      ...emptyCartDetail,
      prescriptionUploadId: 'rx-9',
    }));
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({ kind: 'files', files: [file] });
    const view = renderUpload(true, { purpose: 'cart' }, { attachPrescription });
    expect(view.getByLabelText(attachToCart)).toBeTruthy();
    fireEvent.press(view.getByLabelText(uploadFile));
    expect(await view.findByText('rx.pdf')).toBeTruthy();
    fireEvent.press(view.getByLabelText(attachToCart));
    await waitFor(() => expect(attachPrescription).toHaveBeenCalledWith('access', 'rx-9'));
    expect(await view.findByText('cart-page')).toBeTruthy();
  });

  it('reports cart attach failures', async () => {
    const upload = jest.fn(async () => ({ id: 'rx-9' }));
    const attachPrescription = jest.fn(async () => {
      throw new Error(attachFailed);
    });
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({ kind: 'files', files: [file] });
    const view = renderUpload(true, { purpose: 'cart' }, { attachPrescription });
    fireEvent.press(view.getByLabelText(uploadFile));
    await view.findByText('rx.pdf');
    fireEvent.press(view.getByLabelText(attachToCart));
    expect(await view.findByText(attachFailed)).toBeTruthy();
  });

  it('returns a new upload to the medicine request form', async () => {
    const upload = jest.fn(async () => ({ id: 'rx-req' }));
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload } as never);
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({ kind: 'files', files: [file] });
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
    jest.mocked(pickPrescriptionDocument).mockResolvedValueOnce({ kind: 'files', files: [file] });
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

  it('keeps You when family cannot load', async () => {
    jest.mocked(createPrescriptionApi).mockReturnValue({ upload: jest.fn() } as never);
    const view = renderWithStore(
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="UploadPrescription" component={UploadPrescriptionScreen} />
        </Stack.Navigator>
      </NavigationContainer>,
      {
        preloadedState: signedInState(),
        careApi: { family: jest.fn(async () => Promise.reject(new Error('down'))) } as never,
      },
    );
    expect(await view.findByLabelText(youTag)).toBeTruthy();
    fireEvent.press(view.getByLabelText(youTag));
  });

  it('keeps the send button above the system bar', async () => {
    mockBottomInset(48);
    const view = renderUpload();
    expect(bottomPadding(await view.findByLabelText(sendPrescription))).toBe(48);
    jest.restoreAllMocks();
  });
});
