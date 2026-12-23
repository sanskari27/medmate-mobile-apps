import { act, fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Platform, Text } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

import { renderWithStore, signedInState, signedOutState } from '../../../../../test/render';
import { ApiError } from '../../../../services/api/problem';
import { createPrescriptionApi } from '../../api/prescription.api';
import { closeFile, fileFailed, viewFile } from '../../utils/copy';
import { PrescriptionFileScreen } from './PrescriptionFileScreen';

jest.mock('../../api/prescription.api', () => ({
  createPrescriptionApi: jest.fn(),
}));

const Stack = createNativeStackNavigator();

function renderFile(
  api: Record<string, jest.Mock>,
  params = { uploadId: 'up', fileName: 'rx.jpg', contentType: 'image/jpeg' },
  signedIn = true,
) {
  jest.mocked(createPrescriptionApi).mockReturnValue(api as never);
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator initialRouteName="PrescriptionFile">
        <Stack.Screen name="Home" component={() => <Text>home</Text>} />
        <Stack.Screen
          name="PrescriptionFile"
          component={PrescriptionFileScreen}
          initialParams={params}
        />
      </Stack.Navigator>
    </NavigationContainer>,
    { preloadedState: signedIn ? signedInState() : signedOutState() },
  );
}

describe('PrescriptionFileScreen', () => {
  it('shows a zoomable photo and a PDF', async () => {
    const file = jest.fn(async () => ({
      body: new Uint8Array([1]).buffer,
      contentType: 'image/jpeg',
    }));
    const read = jest.fn(async () => ({
      pages: [{ index: 0, fileName: 'rx.jpg', contentType: 'image/jpeg' }],
    }));
    const view = renderFile({ file, read });
    expect(await view.findByLabelText(viewFile)).toBeTruthy();
    fireEvent.press(view.getByLabelText(closeFile));
    view.unmount();

    const pdf = renderFile(
      {
        file: jest.fn(async () => ({
          body: new Uint8Array([1]).buffer,
          contentType: 'application/pdf',
        })),
        read: jest.fn(async () => ({
          pages: [{ index: 0, fileName: 'rx.pdf', contentType: 'application/pdf' }],
        })),
      },
      { uploadId: 'up', fileName: 'rx.pdf', contentType: 'application/pdf' },
    );
    expect(await pdf.findByLabelText('pdf-file')).toBeTruthy();
    pdf.unmount();

    const os = Platform.OS;
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    jest.mocked(FileSystem.readAsStringAsync).mockResolvedValueOnce('QQ==');
    const android = renderFile(
      {
        file: jest.fn(async () => ({
          body: new Uint8Array([1]).buffer,
          contentType: 'application/pdf',
        })),
        read: jest.fn(async () => ({
          pages: [{ index: 0, fileName: 'rx.pdf', contentType: 'application/pdf' }],
        })),
      },
      { uploadId: 'up', fileName: 'rx.pdf', contentType: 'application/pdf' },
    );
    expect(await android.findByLabelText('pdf-pages')).toBeTruthy();
    android.unmount();

    const photo = renderFile({ file, read });
    expect(await photo.findByLabelText(viewFile)).toBeTruthy();
    photo.unmount();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
  });

  it('reports a missing file, a save failure, and a signed-out customer', async () => {
    const missing = renderFile({
      read: jest.fn(async () => Promise.reject(new ApiError(404, 'Missing', 'Gone'))),
      file: jest.fn(),
    });
    expect(await missing.findByText('Gone')).toBeTruthy();
    missing.unmount();
    const broken = renderFile({
      read: jest.fn(async () => ({
        pages: [{ index: 0, fileName: 'rx.jpg', contentType: 'image/jpeg' }],
      })),
      file: jest.fn(async () => Promise.reject(new Error('down'))),
    });
    expect(await broken.findByText(fileFailed)).toBeTruthy();
    broken.unmount();
    const missingAgain = renderFile({
      read: jest.fn(async () => Promise.reject(new ApiError(404, 'Missing', 'Gone'))),
      file: jest.fn(),
    });
    expect(await missingAgain.findByText('Gone')).toBeTruthy();
    fireEvent.press(missingAgain.getAllByLabelText(closeFile)[1]);
    missingAgain.unmount();

    const failed = renderFile({
      read: jest.fn(async () => Promise.reject(new Error('down'))),
      file: jest.fn(),
    });
    expect(await failed.findByText(fileFailed)).toBeTruthy();
    failed.unmount();

    const directory = FileSystem.cacheDirectory;
    Object.defineProperty(FileSystem, 'cacheDirectory', { value: null, configurable: true });
    const unsaved = renderFile({
      read: jest.fn(async () => ({
        pages: [{ index: 0, fileName: 'rx.jpg', contentType: 'image/jpeg' }],
      })),
      file: jest.fn(async () => ({ body: new ArrayBuffer(0), contentType: 'image/jpeg' })),
    });
    expect(await unsaved.findByText(fileFailed)).toBeTruthy();
    unsaved.unmount();
    Object.defineProperty(FileSystem, 'cacheDirectory', { value: directory, configurable: true });

    const signedOut = renderFile({ file: jest.fn(), read: jest.fn() }, undefined, false);
    expect(signedOut.getByText('Sign in to continue')).toBeTruthy();

    let resolve: (value: unknown) => void = () => undefined;
    const late = renderFile({
      read: jest.fn(
        () =>
          new Promise((done) => {
            resolve = done;
          }),
      ),
      file: jest.fn(),
    });
    late.unmount();
    await act(async () => {
      resolve({ pages: [{ index: 0, fileName: 'rx.jpg', contentType: 'image/jpeg' }] });
    });

    let finishFile: (value: { body: ArrayBuffer; contentType: string }) => void = () => undefined;
    const lateReady = renderFile({
      read: jest.fn(async () => ({
        pages: [{ index: 0, fileName: 'rx.jpg', contentType: 'image/jpeg' }],
      })),
      file: jest.fn(
        () =>
          new Promise((done) => {
            finishFile = done;
          }),
      ),
    });
    await act(async () => undefined);
    lateReady.unmount();
    await act(async () => {
      finishFile({ body: new ArrayBuffer(0), contentType: 'image/jpeg' });
    });

    let rejectWrite: (error: unknown) => void = () => undefined;
    jest.mocked(FileSystem.writeAsStringAsync).mockImplementationOnce(
      () =>
        new Promise((_done, fail) => {
          rejectWrite = fail;
        }),
    );
    const lateSave = renderFile({
      read: jest.fn(async () => ({
        pages: [{ index: 0, fileName: 'rx.jpg', contentType: 'image/jpeg' }],
      })),
      file: jest.fn(async () => ({ body: new ArrayBuffer(0), contentType: 'image/jpeg' })),
    });
    await act(async () => undefined);
    lateSave.unmount();
    await act(async () => {
      rejectWrite(new Error('gone'));
    });

    let reject: (error: unknown) => void = () => undefined;
    const lateError = renderFile({
      read: jest.fn(
        () =>
          new Promise((_value, done) => {
            reject = done;
          }),
      ),
      file: jest.fn(),
    });
    lateError.unmount();
    await act(async () => {
      reject(new Error('down'));
    });
  });
});
