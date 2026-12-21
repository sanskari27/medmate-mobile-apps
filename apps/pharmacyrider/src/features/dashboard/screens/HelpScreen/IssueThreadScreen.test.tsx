import type { ReactElement } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, fireEvent, render } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { configuredApiBaseUrl } from '../../../../config/env';
import { ApiError } from '../../../../services/api/problem';
import type { SupportApi } from '../../api/support.api';
import type { SupportCase } from '../../types/support';

import {
  helpBack,
  issuesAttach,
  issuesCamera,
  issuesFailed,
  issuesMarkResolved,
  issuesMessagePlaceholder,
  issuesPhoto,
  issuesPhotoDenied,
  issuesRemovePhoto,
  issuesResolved,
  issuesSend,
  issuesTitle,
  tryAgain,
} from '../../utils/copy';
import { IssueThreadScreen } from './IssueThreadScreen';

const tall = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const Stack = createNativeStackNavigator();

const item: SupportCase = {
  id: 'case-1',
  ticketNumber: 'TKT-1',
  subject: 'Dark lane',
  category: 'Safety',
  status: 'waiting',
  assigneeName: null,
  createdAt: '2026-12-06T10:00:00.000Z',
  resolvedAt: null,
  messages: [
    {
      id: 'm1',
      authorId: 'rider-1',
      authorName: 'Imran',
      body: 'It is dark',
      imageUrl: null,
      createdAt: '2026-12-06T10:01:00.000Z',
    },
    {
      id: 'm2',
      authorId: 'agent',
      authorName: '',
      body: 'Stay on the main road',
      imageUrl: null,
      createdAt: '2026-12-06T10:02:00.000Z',
    },
    {
      id: 'm-photo',
      authorId: 'agent',
      authorName: 'Nia',
      body: '',
      imageUrl: `${configuredApiBaseUrl()}/api/v1/support/messages/m-photo/image`,
      createdAt: '2026-12-06T15:04:00.000Z',
    },
  ],
};

function renderThread(ui: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={tall}>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Thread">{() => ui}</Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>,
  );
}

function api(overrides: Partial<SupportApi> = {}): SupportApi {
  return {
    list: jest.fn(),
    read: jest.fn(async () => item),
    create: jest.fn(),
    send: jest.fn(async () => ({
      id: 'm3',
      authorId: 'rider-1',
      authorName: 'Imran',
      body: 'Thanks',
      imageUrl: null,
      createdAt: '2026-12-06T10:03:00.000Z',
    })),
    resolve: jest.fn(async () => ({ ...item, status: 'resolved' as const })),
    ...overrides,
  };
}

describe('IssueThreadScreen', () => {
  it('needs a session', () => {
    const view = renderThread(
      <IssueThreadScreen token="" caseId="case-1" accountId="rider-1" onBack={() => undefined} />,
    );
    expect(view.getByText(issuesTitle)).toBeTruthy();
    expect(view.getByText(issuesFailed)).toBeTruthy();
  });

  it('shows the thread, sends a message, and marks it resolved', async () => {
    const support = api();
    const onBack = jest.fn();
    const view = renderThread(
      <IssueThreadScreen
        token="token"
        caseId="case-1"
        accountId="rider-1"
        api={support}
        onBack={onBack}
      />,
    );
    expect(await view.findByText('It is dark')).toBeTruthy();
    expect(view.getByLabelText(issuesPhoto).props.source).toEqual({
      uri: `${configuredApiBaseUrl()}/api/v1/support/messages/m-photo/image`,
      headers: { Authorization: 'Bearer token' },
    });
    expect(view.getByText('Support')).toBeTruthy();
    expect(view.getByText('Waiting for support')).toBeTruthy();
    expect(view.getByLabelText(issuesSend)).toBeDisabled();
    fireEvent.changeText(view.getByLabelText(issuesMessagePlaceholder), '  Thanks  ');
    fireEvent.press(view.getByLabelText(issuesSend));
    expect(await view.findByText('Thanks')).toBeTruthy();
    fireEvent.press(view.getByLabelText(issuesMarkResolved));
    expect(await view.findByText(issuesResolved)).toBeTruthy();
    fireEvent.press(view.getByLabelText(helpBack));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('attaches a photo, drops a cancelled pick, and reports denied camera access', async () => {
    const support = api();
    const view = renderThread(
      <IssueThreadScreen
        token="token"
        caseId="case-1"
        accountId="rider-1"
        api={support}
        onBack={() => undefined}
      />,
    );
    expect(await view.findByText('It is dark')).toBeTruthy();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: true,
      assets: null,
    });
    fireEvent.press(view.getByLabelText(issuesAttach));
    expect(view.queryByLabelText(issuesRemovePhoto)).toBeNull();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: 'file://lane.jpg',
          mimeType: 'image/jpeg',
          fileName: 'lane.jpg',
          width: 1,
          height: 1,
        },
      ],
    });
    fireEvent.press(view.getByLabelText(issuesAttach));
    fireEvent.press(await view.findByLabelText(issuesRemovePhoto));
    expect(view.queryByLabelText(issuesRemovePhoto)).toBeNull();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: 'file://lane.jpg',
          mimeType: 'image/jpeg',
          fileName: 'lane.jpg',
          width: 1,
          height: 1,
        },
      ],
    });
    fireEvent.press(view.getByLabelText(issuesAttach));
    expect(await view.findByLabelText(issuesRemovePhoto)).toBeTruthy();
    fireEvent.press(view.getByLabelText(issuesSend));
    expect(support.send).toHaveBeenCalledWith('token', 'case-1', '', {
      uri: 'file://lane.jpg',
      name: 'lane.jpg',
      type: 'image/jpeg',
    });
    jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({
      status: 'denied',
      expires: 'never',
      granted: false,
      canAskAgain: true,
    } as never);
    fireEvent.press(view.getByLabelText(issuesCamera));
    expect(await view.findByText(issuesPhotoDenied)).toBeTruthy();
  });

  it('retries a failed read and a failed send', async () => {
    const support = api({ read: jest.fn(async () => Promise.reject(new Error('down'))) });
    const view = renderThread(
      <IssueThreadScreen
        token="token"
        caseId="case-1"
        accountId="rider-1"
        api={support}
        onBack={() => undefined}
      />,
    );
    expect(await view.findByText(issuesFailed)).toBeTruthy();
    support.read = jest.fn(async () => Promise.reject(new ApiError(404, 'Missing', 'Not found')));
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText('Not found')).toBeTruthy();
    support.read = jest.fn(async () => ({
      ...item,
      status: 'open' as const,
      assigneeName: 'Nia',
      messages: undefined,
    }));
    fireEvent.press(view.getByLabelText(tryAgain));
    expect(await view.findByText('Picked up by Nia')).toBeTruthy();
    support.send = jest.fn(async () => Promise.reject(new Error('down')));
    fireEvent.changeText(view.getByLabelText(issuesMessagePlaceholder), 'Again');
    fireEvent.press(view.getByLabelText(issuesSend));
    expect(await view.findByText(issuesFailed)).toBeTruthy();
    support.send = jest.fn(async () =>
      Promise.reject(new ApiError(409, 'Conflict', 'Already resolved')),
    );
    fireEvent.press(view.getByLabelText(issuesSend));
    expect(await view.findByText('Already resolved')).toBeTruthy();
    support.resolve = jest.fn(async () => Promise.reject(new Error('down')));
    fireEvent.press(view.getByLabelText(issuesMarkResolved));
    expect(await view.findByText(issuesFailed)).toBeTruthy();
    support.resolve = jest.fn(async () =>
      Promise.reject(new ApiError(409, 'Conflict', 'Already closed')),
    );
    fireEvent.press(view.getByLabelText(issuesMarkResolved));
    expect(await view.findByText('Already closed')).toBeTruthy();
  });

  it('reloads while open and ignores a read that finishes after close', async () => {
    const support = api();
    const view = renderThread(
      <IssueThreadScreen
        token="token"
        caseId="case-1"
        accountId="rider-1"
        api={support}
        onBack={() => undefined}
      />,
    );
    expect(await view.findByText('It is dark')).toBeTruthy();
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
    let fail: (error: Error) => void = () => undefined;
    const pending = api({
      read: jest.fn(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      ),
    });
    const hanging = renderThread(
      <IssueThreadScreen
        token="token"
        caseId="case-1"
        accountId="rider-1"
        api={pending}
        onBack={() => undefined}
      />,
    );
    hanging.unmount();
    await act(async () => {
      finish(item);
    });
    const rejected = api({
      read: jest.fn(
        () =>
          new Promise((_resolve, reject) => {
            fail = reject;
          }),
      ),
    });
    const closed = renderThread(
      <IssueThreadScreen
        token="token"
        caseId="case-1"
        accountId="rider-1"
        api={rejected}
        onBack={() => undefined}
      />,
    );
    closed.unmount();
    await act(async () => {
      fail(new Error('down'));
    });
  });
});
