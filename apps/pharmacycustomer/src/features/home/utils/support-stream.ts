import { useEffect, useRef } from 'react';

import { configuredApiBaseUrl } from '../../../config/env';

export function supportStreamUrl(baseUrl: string): string {
  const url = new URL(baseUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = '/support/stream';
  url.search = '';
  url.hash = '';
  return url.toString();
}

export function supportStreamEvent(data: unknown): boolean {
  return (
    typeof data === 'string' && (data.includes('case.updated') || data.includes('message.created'))
  );
}

export function useSupportStream(token: string | null, onEvent: () => void) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!token || typeof WebSocket === 'undefined') return;
    let current: WebSocket;
    let stopped = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      const socket = new WebSocket(supportStreamUrl(configuredApiBaseUrl()));
      current = socket;
      socket.onopen = () => {
        attempt = 0;
        socket.send(JSON.stringify({ type: 'auth', accessToken: token }));
      };
      socket.onmessage = (event) => {
        if (supportStreamEvent(event.data)) onEventRef.current();
      };
      socket.onclose = () => {
        if (stopped) return;
        attempt += 1;
        timer = setTimeout(connect, Math.min(10000, 500 * attempt));
      };
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      current.close();
    };
  }, [token]);
}
