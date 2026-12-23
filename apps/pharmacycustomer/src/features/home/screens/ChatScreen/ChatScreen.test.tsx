import type { ReactElement } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { act, fireEvent } from '@testing-library/react-native';
import { KeyboardAvoidingView } from 'react-native';

import { renderWithStore, signedInState } from '../../../../../test/render';
import { ApiError } from '../../../../services/api/problem';
import type { SupportApi } from '../../api/support.api';
import type { SupportCase } from '../../types/support';
import {
  chatCancel,
  chatEmpty,
  chatFailed,
  chatOpen,
  chatRaise,
  chatSignIn,
  chatStart,
  chatSubmit,
  chatTitle,
  tryAgain,
} from '../../utils/copy';
import { ChatScreen } from './ChatScreen';

const Stack = createNativeStackNavigator();

const item: SupportCase = {
  id: 'case-1',
  ticketNumber: 'TKT-1',
  subject: 'Late order',
  category: 'Orders',
  status: 'open',
  assigneeName: 'Nia',
  createdAt: '2026-12-06T10:00:00.000Z',
  resolvedAt: null,
};

function renderChat(ui: ReactElement, signedIn = true) {
  return renderWithStore(
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Chat">{() => ui}</Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>,
    signedIn ? { preloadedState: signedInState() } : undefined,
  );
}

function api(overrides: Partial<SupportApi> = {}): SupportApi {
  return {
    list: jest.fn(async () => ({
      cases: [
        item,
        { ...item, id: 'case-2', ticketNumber: 'TKT-2', subject: 'Wallet', assigneeName: null },
      ],
      page: 1,
      size: 25,
      total: 2,
    })),
    read: jest.fn(async () => item),
    create: jest.fn(async () => item),
    send: jest.fn(),
    resolve: jest.fn(),
    ...overrides,
  };
}

describe('ChatScreen', () => {
  it('asks the shopper to sign in', () => {
    const view = renderChat(<ChatScreen onOpen={() => undefined} />, false);
    expect(view.getByText(chatTitle)).toBeTruthy();
    expect(view.getByText(chatSignIn)).toBeTruthy();
  });

  it('lists an issue, starts a chat, and raises another', async () => {
    const support = api();
    const onOpen = jest.fn();
    const view = renderChat(<ChatScreen api={support} onOpen={onOpen} />);
    expect(await view.findByLabelText('Late order, TKT-1')).toBeTruthy();
    expect(view.getByText('Picked up by Nia')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Late order, TKT-1'));
    expect(onOpen).toHaveBeenCalledWith('case-1');
    fireEvent.press(view.getByLabelText(chatStart));
    expect(view.getByLabelText(chatOpen)).toBeDisabled();
    fireEvent.changeText(view.getByLabelText('Subject'), '  Where is it?  ');
    fireEvent.press(view.getByLabelText(chatOpen));
    await view.findByLabelText('Late order, TKT-1');
    expect(support.create).toHaveBeenCalledWith('access', {
      kind: 'chat',
      subject: 'Where is it?',
    });
    fireEvent.press(view.getByLabelText(chatRaise));
    fireEvent.press(view.getByLabelText('Delivery'));
    fireEvent.changeText(view.getByLabelText('Subject'), 'Bag torn');
    fireEvent.changeText(view.getByLabelText('Details'), 'The seal was open');
    fireEvent.press(view.getByLabelText(chatSubmit));
    await view.findByText('Picked up by Nia');
    expect(support.create).toHaveBeenCalledWith('access', {
      kind: 'ticket',
      subject: 'Bag torn',
      category: 'Delivery',
      details: 'The seal was open',
    });
    fireEvent.press(view.getByLabelText(chatRaise));
    fireEvent.press(view.getByLabelText(chatCancel));
    expect(view.queryByLabelText(chatCancel)).toBeNull();
    const sockets = (
      globalThis as {
        __supportSockets?: { onmessage: ((event: { data: unknown }) => void) | null }[];
      }
    ).__supportSockets;
    const before = jest.mocked(support.list).mock.calls.length;
    await act(async () => {
      sockets?.at(-1)?.onmessage?.({ data: 'case.updated' });
    });
    expect(support.list).toHaveBeenCalledTimes(before + 1);
  });

  it('shows an empty list and a failed load', async () => {
    const empty = api({ list: jest.fn(async () => ({ cases: [], page: 1, size: 25, total: 0 })) });
    const view = renderChat(<ChatScreen api={empty} onOpen={() => undefined} />);
    expect(await view.findByText(chatEmpty)).toBeTruthy();
    const failed = api({ list: jest.fn(async () => Promise.reject(new Error('down'))) });
    const again = renderChat(<ChatScreen api={failed} onOpen={() => undefined} />);
    expect(await again.findByText(chatFailed)).toBeTruthy();
    failed.list = jest.fn(async () => Promise.reject(new ApiError(500, 'Bad', 'Try later')));
    fireEvent.press(again.getByLabelText(tryAgain));
    expect(await again.findByText('Try later')).toBeTruthy();
    failed.create = jest.fn(async () => Promise.reject(new Error('nope')));
    fireEvent.press(again.getByLabelText(chatStart));
    fireEvent.changeText(again.getByLabelText('Subject'), 'Hello');
    fireEvent.press(again.getByLabelText(chatOpen));
    expect(await again.findByText(chatFailed)).toBeTruthy();
    failed.create = jest.fn(async () =>
      Promise.reject(new ApiError(400, 'Bad', 'Subject is required')),
    );
    fireEvent.press(again.getByLabelText(chatOpen));
    expect(await again.findByText('Subject is required')).toBeTruthy();
    const refused = api({
      create: jest.fn(async () => Promise.reject(new ApiError(400, 'Bad', 'Too long'))),
    });
    const ready = renderChat(<ChatScreen api={refused} onOpen={() => undefined} />);
    expect(await ready.findByLabelText('Late order, TKT-1')).toBeTruthy();
    fireEvent.press(ready.getByLabelText(chatStart));
    fireEvent.changeText(ready.getByLabelText('Subject'), 'Hello');
    fireEvent.press(ready.getByLabelText(chatOpen));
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
    const view = renderChat(<ChatScreen api={pending} onOpen={() => undefined} />);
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
    const second = renderChat(<ChatScreen api={rejected} onOpen={() => undefined} />);
    second.unmount();
    await act(async () => {
      fail(new Error('down'));
    });
  });

  it('lifts the form with the keyboard', () => {
    const view = renderChat(<ChatScreen onOpen={() => undefined} />, false);
    expect(view.UNSAFE_getByType(KeyboardAvoidingView).props.behavior).toBe('padding');
  });
});
