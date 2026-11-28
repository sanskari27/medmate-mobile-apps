import { act, fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import { renderWithStore, signedInState, signedOutState } from '../../../../../test/render';
import { ApiError } from '../../../../services/api/problem';
import { createPrescriptionApi } from '../../api/prescription.api';
import { pickPrescriptionDocument, takePrescriptionPhoto } from '../../utils/capture';
import {
  addPrescription,
  chooseFile,
  consultLink,
  sendPrescription,
  takePhoto,
  uploadFile,
} from '../../utils/copy';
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

function renderUpload(signedIn = true) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="UploadPrescription" component={UploadPrescriptionScreen} />
        <Stack.Screen name="PrescriptionDetail" component={() => <Text>detail</Text>} />
      </Stack.Navigator>
    </NavigationContainer>,
    { preloadedState: signedIn ? signedInState() : signedOutState() },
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
});
