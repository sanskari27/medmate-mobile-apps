import type { ReactElement } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ApiError } from '../../../../services/api/problem';
import type { SupportApi } from '../../api/support.api';
import type { SupportCase } from '../../types/support';
import {
  helpBack,
  issuesBody,
  issuesCancel,
  issuesFailed,
  issuesOpen,
  issuesRaise,
  issuesStart,
  issuesSubmit,
  tryAgain,
} from '../../utils/copy';
import { IssuesScreen } from './IssuesScreen';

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
};

function renderIssues(ui: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={tall}>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Issues">{() => ui}</Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>,
  );
}

function api(overrides: Partial<SupportApi> = {}): SupportApi {
  return {
    list: jest.fn(async () => ({
      cases: [
        item,
        { ...item, id: 'case-2', assigneeName: 'Nia', subject: 'Pay', ticketNumber: 'TKT-2' },
      ],
      page: 1,
      size: 25,
      total: 2,
    })),
    read: jest.fn(),
    create: jest.fn(async () => item),
    send: jest.fn(),
    resolve: jest.fn(),
    ...overrides,
  };
}

describe('IssuesScreen', () => {
  it('lists issues and opens a chat or a ticket', async () => {
    const support = api();
    const onOpen = jest.fn();
    const onBack = jest.fn();
    const view = renderIssues(
      <IssuesScreen token="token" api={support} onBack={onBack} onOpen={onOpen} />,
    );
    expect(await view.findByLabelText('Dark lane, TKT-1')).toBeTruthy();
    expect(view.getByText('Picked up by Nia')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Dark lane, TKT-1'));
    expect(onOpen).toHaveBeenCalledWith('case-1');
    fireEvent.press(view.getByLabelText(issuesStart));
    expect(view.getByLabelText(issuesOpen)).toBeDisabled();
    fireEvent.changeText(view.getByLabelText('Subject'), '  Map  ');
    fireEvent.press(view.getByLabelText(issuesOpen));
    await waitFor(() =>
      expect(support.create).toHaveBeenCalledWith('token', { kind: 'chat', subject: 'Map' }),
    );
    fireEvent.press(view.getByLabelText(issuesRaise));
    fireEvent.press(view.getByLabelText('Payout'));
    fireEvent.changeText(view.getByLabelText('Subject'), 'Missing');
    fireEvent.changeText(view.getByLabelText('Details'), 'No payout');
    fireEvent.press(view.getByLabelText(issuesSubmit));
    await waitFor(() =>
      expect(support.create).toHaveBeenCalledWith('token', {
        kind: 'ticket',
        subject: 'Missing',
        category: 'Payout',
        details: 'No payout',
      }),
    );
    fireEvent.press(view.getByLabelText(issuesRaise));
    fireEvent.press(view.getByLabelText(issuesCancel));
    fireEvent.press(view.getByLabelText(helpBack));
    expect(onBack).toHaveBeenCalledTimes(1);
    const sockets = (
      globalThis as {
        __supportSockets?: { onmessage: ((event: { data: unknown }) => void) | null }[];
      }
    ).__supportSockets;
    const before = jest.mocked(support.list).mock.calls.length;
    await act(async () => {
      sockets?.at(-1)?.onmessage?.({ data: 'message.created' });
    });
    expect(support.list).toHaveBeenCalledTimes(before + 1);
  });

  it('shows an empty list and a failed load', async () => {
    const empty = api({ list: jest.fn(async () => ({ cases: [], page: 1, size: 25, total: 0 })) });
    const view = renderIssues(
      <IssuesScreen token="token" api={empty} onBack={() => undefined} onOpen={() => undefined} />,
    );
    expect(await view.findByText(issuesBody)).toBeTruthy();
    const failed = api({ list: jest.fn(async () => Promise.reject(new Error('down'))) });
    const again = renderIssues(
      <IssuesScreen token="token" api={failed} onBack={() => undefined} onOpen={() => undefined} />,
    );
    expect(await again.findByText(issuesFailed)).toBeTruthy();
    failed.list = jest.fn(async () => Promise.reject(new ApiError(500, 'Bad', 'Try later')));
    fireEvent.press(again.getByLabelText(tryAgain));
    expect(await again.findByText('Try later')).toBeTruthy();
    failed.create = jest.fn(async () => Promise.reject(new Error('nope')));
    fireEvent.press(again.getByLabelText(issuesStart));
    fireEvent.changeText(again.getByLabelText('Subject'), 'Hello');
    fireEvent.press(again.getByLabelText(issuesOpen));
    expect(await again.findByText(issuesFailed)).toBeTruthy();
    failed.create = jest.fn(async () =>
      Promise.reject(new ApiError(400, 'Bad', 'Subject is required')),
    );
    fireEvent.press(again.getByLabelText(issuesOpen));
    expect(await again.findByText('Subject is required')).toBeTruthy();
    const refused = api({
      create: jest.fn(async () => Promise.reject(new ApiError(400, 'Bad', 'Too long'))),
    });
    const ready = renderIssues(
      <IssuesScreen
        token="token"
        api={refused}
        onBack={() => undefined}
        onOpen={() => undefined}
      />,
    );
    expect(await ready.findByLabelText('Dark lane, TKT-1')).toBeTruthy();
    fireEvent.press(ready.getByLabelText(issuesStart));
    fireEvent.changeText(ready.getByLabelText('Subject'), 'Hello');
    fireEvent.press(ready.getByLabelText(issuesOpen));
    expect(await ready.findByText('Too long')).toBeTruthy();
  });

  it('ignores a list that finishes after the screen closes', async () => {
    let finish: (value: { cases: []; page: number; size: number; total: number }) => void = () =>
      undefined;
    let fail: (error: Error) => void = () => undefined;
    const pending = api({
      list: jest.fn(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      ),
    });
    const view = renderIssues(
      <IssuesScreen
        token="token"
        api={pending}
        onBack={() => undefined}
        onOpen={() => undefined}
      />,
    );
    view.unmount();
    await act(async () => {
      finish({ cases: [], page: 1, size: 25, total: 0 });
    });
    const rejected = api({
      list: jest.fn(
        () =>
          new Promise((_resolve, reject) => {
            fail = reject;
          }),
      ),
    });
    const second = renderIssues(
      <IssuesScreen
        token="token"
        api={rejected}
        onBack={() => undefined}
        onOpen={() => undefined}
      />,
    );
    second.unmount();
    await act(async () => {
      fail(new Error('down'));
    });
  });
});
