export function createSocket(url = process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:3001/ws') {
  if (typeof window === 'undefined') {
    return undefined;
  }

  return new WebSocket(url);
}
