import { NowcastMessage } from './types';

export type NowcastSubscription = {
  close: () => void;
};

const DEFAULT_WS_URL = 'ws://localhost:3001/ws';

export function subscribeNowcast(districtId: number, onMessage: (message: NowcastMessage) => void): NowcastSubscription {
  if (typeof window === 'undefined') {
    return { close: () => undefined };
  }

  const baseUrl = process.env.NEXT_PUBLIC_WS_URL ?? DEFAULT_WS_URL;
  const url = new URL(baseUrl);
  url.searchParams.set('district_id', String(districtId));

  const socket = new WebSocket(url.toString());

  socket.addEventListener('message', (event) => {
    try {
      const parsed = JSON.parse(event.data) as NowcastMessage;
      onMessage(parsed);
    } catch (error) {
      console.error('Failed to parse nowcast message', error);
    }
  });

  return {
    close: () => {
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
    },
  };
}
