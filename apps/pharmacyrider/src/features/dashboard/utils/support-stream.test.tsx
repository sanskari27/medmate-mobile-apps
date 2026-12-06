import { Text } from '@medmate/base-components';
import { act, render } from '@testing-library/react-native';
import { useState } from 'react';

import { supportStreamEvent, supportStreamUrl, useSupportStream } from './support-stream';

type Sock = {
  sent: string[];
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
};

function sockets(): Sock[] {
  return (globalThis as { __supportSockets?: Sock[] }).__supportSockets ?? [];
}

function Probe({ token }: { token: string | null }) {
  const [hits, setHits] = useState(0);
  useSupportStream(token, () => setHits((value) => value + 1));
  return <Text>{String(hits)}</Text>;
}

describe('support stream', () => {
  it('builds the socket url and recognises case events', () => {
    expect(supportStreamUrl('https://api.example.com/v1')).toBe(
      'wss://api.example.com/support/stream',
    );
    expect(supportStreamUrl('http://127.0.0.1:8080')).toBe('ws://127.0.0.1:8080/support/stream');
    expect(supportStreamEvent('case.updated')).toBe(true);
    expect(supportStreamEvent('message.created')).toBe(true);
    expect(supportStreamEvent('ready')).toBe(false);
    expect(supportStreamEvent(null)).toBe(false);
  });

  it('authenticates, refreshes on a case event, and reconnects', () => {
    jest.useFakeTimers();
    const before = sockets().length;
    const view = render(<Probe token="token" />);
    const socket = sockets().at(-1);
    act(() => socket?.onopen?.());
    expect(socket?.sent[0]).toContain('token');
    act(() => socket?.onmessage?.({ data: 'message.created' }));
    act(() => socket?.onmessage?.({ data: 'ready' }));
    expect(view.getByText('1')).toBeTruthy();
    act(() => socket?.onclose?.());
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(sockets().length).toBe(before + 2);
    view.unmount();
    jest.useRealTimers();
  });

  it('does nothing without a token or a socket', () => {
    const before = sockets().length;
    render(<Probe token={null} />);
    const saved = globalThis.WebSocket;
    delete (globalThis as { WebSocket?: typeof WebSocket }).WebSocket;
    render(<Probe token="token" />);
    globalThis.WebSocket = saved;
    expect(sockets().length).toBe(before);
  });
});
