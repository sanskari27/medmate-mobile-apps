import { Text } from '@medmate/base-components';
import { act, render } from '@testing-library/react-native';
import { useState } from 'react';

import { supportStreamEvent, supportStreamUrl, useSupportStream } from './support-stream';

type Sock = {
  url: string;
  sent: string[];
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
  close: () => void;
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
    expect(supportStreamUrl('http://127.0.0.1:8080/api?x=1#y')).toBe(
      'ws://127.0.0.1:8080/support/stream',
    );
    expect(supportStreamUrl('https://api.example.com')).toBe(
      'wss://api.example.com/support/stream',
    );
    expect(supportStreamEvent('{"type":"case.updated"}')).toBe(true);
    expect(supportStreamEvent('message.created')).toBe(true);
    expect(supportStreamEvent('ready')).toBe(false);
    expect(supportStreamEvent(1)).toBe(false);
  });

  it('authenticates, refreshes on a case event, and reconnects', () => {
    jest.useFakeTimers();
    const before = sockets().length;
    const view = render(<Probe token="token" />);
    const socket = sockets().at(-1);
    expect(socket).toBeTruthy();
    act(() => socket?.onopen?.());
    expect(socket?.sent[0]).toContain('token');
    act(() => socket?.onmessage?.({ data: '{"type":"case.updated"}' }));
    act(() => socket?.onmessage?.({ data: 'ready' }));
    act(() => socket?.onmessage?.({ data: 4 }));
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
    expect(sockets().length).toBe(before);
    const saved = globalThis.WebSocket;
    // The hook skips the connection when the runtime has no socket.
    delete (globalThis as { WebSocket?: typeof WebSocket }).WebSocket;
    render(<Probe token="token" />);
    globalThis.WebSocket = saved;
    expect(sockets().length).toBe(before);
  });
});
