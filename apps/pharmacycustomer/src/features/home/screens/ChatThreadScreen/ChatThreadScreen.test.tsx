import type { ReactElement } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, fireEvent } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import { renderWithStore, signedInState } from '../../../../../test/render';
import { configuredApiBaseUrl } from '../../../../config/env';
import { ApiError } from '../../../../services/api/problem';
import type { SupportApi } from '../../api/support.api';
import type { SupportCase, SupportMessage } from '../../types/support';

import {
  chatAttach,
  chatBack,
  chatCamera,
  chatFailed,
  chatMarkResolved,
  chatMessagePlaceholder,
  chatPhoto,
  chatPhotoDenied,
  chatRemovePhoto,
  chatResolved,
  chatSend,
  tryAgain,
} from '../../utils/copy';
import { ChatThreadScreen } from './ChatThreadScreen';

const Stack = createNativeStackNavigator();

const message: SupportMessage = {
  id: 'm1',
  authorId: 'account-1',
  authorName: 'Priya',
  body: 'Where is it?',
  imageUrl: null,
  createdAt: '2026-12-06T10:01:00.000Z',
};

const item: SupportCase = {
  id: 'case-1',
  ticketNumber: 'TKT-1',
  subject: 'Late order',
  category: 'Orders',
  status: 'waiting',
  assigneeName: null,
  createdAt: '2026-12-06T10:00:00.000Z',
  resolvedAt: null,
  messages: [
    message,
    { ...message, id: 'm2', authorId: 'agent', authorName: '', body: 'On the way' },
    {
      ...message,
      id: 'm-photo',
      authorId: 'agent',
      authorName: 'Nia',
      body: '',
      imageUrl: `${configuredApiBaseUrl()}/api/v1/support/messages/m-photo/image`,
      createdAt: '2026-12-06T15:04:00.000Z',
    },
  ],
};

function renderThread(ui: ReactElement, signedIn = true) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Thread">{() => ui}</Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    signedIn ? { preloadedState: signedInState() } : undefined,
  );
}

function api(overrides: Partial<SupportApi> = {}): SupportApi {
  return {
    list: jest.fn(),
    read: jest.fn(async () => item),
    create: jest.fn(),
    send: jest.fn(async () => ({
      id: 'm3',
      authorId: 'account-1',
      authorName: 'Priya',
      body: 'Thanks',
      imageUrl: null,
      createdAt: '2026-12-06T10:02:00.000Z',
    })),
    resolve: jest.fn(async () => ({
      ...item,
      status: 'resolved' as const,
      messages: item.messages,
    })),
    ...overrides,
  };
}

describe('ChatThreadScreen', () => {
  it('needs a session', () => {
    const view = renderThread(<ChatThreadScreen caseId="case-1" onBack={() => undefined} />, false);
    expect(view.getByText(chatFailed)).toBeTruthy();
  });

  it('shows the thread, sends a message, and marks it resolved', async () => {
    const support = api();
    const onBack = jest.fn();
    const view = renderThread(<ChatThreadScreen caseId="case-1" api={support} onBack={onBack} />);
    expect(await view.findByText('Where is it?')).toBeTruthy();
    expect(view.getByText('On the way')).toBeTruthy();
    expect(view.getByLabelText(chatPhoto).props.source).toEqual({
      uri: `${configuredApiBaseUrl()}/api/v1/support/messages/m-photo/image`,
      headers: { Authorization: 'Bearer access' },
    });
    expect(view.getByText('Support')).toBeTruthy();
    expect(view.getByText('Waiting for support')).toBeTruthy();
    expect(view.getByLabelText(chatSend)).toBeDisabled();
    fireEvent.changeText(view.getByLabelText(chatMessagePlaceholder), '  Thanks  ');
    fireEvent.press(view.getByLabelText(chatSend));
    expect(await view.findByText('Thanks')).toBeTruthy();
    fireEvent.press(view.getByLabelText(chatMarkResolved));
    expect(await view.findByText(chatResolved)).toBeTruthy();
    expect(view.queryByLabelText(chatSend)).toBeNull();
    fireEvent.press(view.getByLabelText(chatBack));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('attaches a photo, drops a cancelled pick, and reports denied camera access', async () => {
    const support = api();
    const view = renderThread(
      <ChatThreadScreen caseId="case-1" api={support} onBack={() => undefined} />,
    );
    expect(await view.findByText('Where is it?')).toBeTruthy();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: true,
      assets: null,
    });
    fireEvent.press(view.getByLabelText(chatAttach));
    expect(view.queryByLabelText(chatRemovePhoto)).toBeNull();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: 'file://photo.jpg',
          mimeType: 'image/jpeg',
          fileName: 'photo.jpg',
          width: 1,
          height: 1,
        },
      ],
    });
    fireEvent.press(view.getByLabelText(chatAttach));
    fireEvent.press(await view.findByLabelText(chatRemovePhoto));
    expect(view.queryByLabelText(chatRemovePhoto)).toBeNull();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: 'file://photo.jpg',
          mimeType: 'image/jpeg',
          fileName: 'photo.jpg',
          width: 1,
          height: 1,
        },
      ],
    });
    fireEvent.press(view.getByLabelText(chatAttach));
    expect(await view.findByLabelText(chatRemovePhoto)).toBeTruthy();
    fireEvent.press(view.getByLabelText(chatSend));
    expect(support.send).toHaveBeenCalledWith('access', 'case-1', '', {
      uri: 'file://photo.jpg',
      name: 'photo.jpg',
      type: 'image/jpeg',
    });
    jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({
      status: 'denied',
      expires: 'never',
      granted: false,
      canAskAgain: true,
    } as ImagePicker.PermissionResponse);
    fireEvent.press(view.getByLabelText(chatCamera));
    expect(await view.findByText(chatPhotoDenied)).toBeTruthy();
  });

  it('retries a failed read and a failed send', async () => {
    const support = api({
      read: jest.fn(async () => Promise.reject(new Error('down'))),
    });
    const view = renderThread(
      <ChatThreadScreen caseId="case-1" api={support} onBack={() => undefined} />,
    );
    expect(await view.findByText(chatFailed)).toBeTruthy();
    support.read = jest.fn(async () => Promise.reject(new ApiError(404, 'Missing', 'Not found')));
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText('Not found')).toBeTruthy();
    support.read = jest.fn(async () => ({ ...item, status: 'open' as const, assigneeName: 'Nia' }));
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText('Picked up by Nia')).toBeTruthy();
    support.send = jest.fn(async () => Promise.reject(new Error('down')));
    fireEvent.changeText(view.getByLabelText(chatMessagePlaceholder), 'Again');
    fireEvent.press(view.getByLabelText(chatSend));
    expect(await view.findByText(chatFailed)).toBeTruthy();
    support.send = jest.fn(async () =>
      Promise.reject(new ApiError(409, 'Conflict', 'Already resolved')),
    );
    fireEvent.press(view.getByLabelText(chatSend));
    expect(await view.findByText('Already resolved')).toBeTruthy();
    support.resolve = jest.fn(async () => Promise.reject(new Error('down')));
    fireEvent.press(view.getByLabelText(chatMarkResolved));
    expect(await view.findByText(chatFailed)).toBeTruthy();
    support.resolve = jest.fn(async () =>
      Promise.reject(new ApiError(409, 'Conflict', 'Already closed')),
    );
    fireEvent.press(view.getByLabelText(chatMarkResolved));
    expect(await view.findByText('Already closed')).toBeTruthy();
  });

  it('reloads while the thread is open and ignores a read that finishes after close', async () => {
    const support = api();
    const view = renderThread(
      <ChatThreadScreen caseId="case-1" api={support} onBack={() => undefined} />,
    );
    expect(await view.findByText('Where is it?')).toBeTruthy();
    const sockets = (
      globalThis as {
        __supportSockets?: { onmessage: ((event: { data: unknown }) => void) | null }[];
      }
    ).__supportSockets;
    await act(async () => {
      sockets?.at(-1)?.onmessage?.({ data: 'case.updated' });
    });
    expect(support.read).toHaveBeenCalledTimes(2);
    let finish: (value: SupportCase) => void = () => undefined;
    const pending = api({
      read: jest.fn(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      ),
    });
    const hanging = renderThread(
      <ChatThreadScreen caseId="case-1" api={pending} onBack={() => undefined} />,
    );
    hanging.unmount();
    await act(async () => {
      finish(item);
    });
    let fail: (error: Error) => void = () => undefined;
    const rejected = api({
      read: jest.fn(
        () =>
          new Promise((_resolve, reject) => {
            fail = reject;
          }),
      ),
    });
    const closed = renderThread(
      <ChatThreadScreen caseId="case-1" api={rejected} onBack={() => undefined} />,
    );
    closed.unmount();
    await act(async () => {
      fail(new Error('down'));
    });
  });
});
