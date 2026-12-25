import type { Request, Response } from 'express';

export type RealtimeEventType =
  | 'repair_updated'
  | 'order_updated'
  | 'product_updated';

interface SseClient {
  id: number;
  ip: string;
  res: Response;
  heartbeat: NodeJS.Timeout;
}

const MAX_SSE_CLIENTS = 100;
const MAX_CLIENTS_PER_IP = 10;

const clients = new Set<SseClient>();
let nextClientId = 1;

export function subscribeRealtimeEvents(req: Request, res: Response): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  let ipCount = 0;
  for (const c of clients) {
    if (c.ip === ip) ipCount++;
  }

  if (clients.size >= MAX_SSE_CLIENTS || ipCount >= MAX_CLIENTS_PER_IP) {
    res.status(429).json({
      success: false,
      error: { code: 'TOO_MANY_CONNECTIONS', message: 'Too many active event streams' },
    });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  // Suggest automatic reconnect in 3s
  res.write('retry: 3000\n');
  res.write(': connected\n\n');

  const cleanup = () => {
    clearInterval(heartbeat);
    clients.delete(client);
  };

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      cleanup();
    }
  }, 25000);

  const client: SseClient = {
    id: nextClientId++,
    ip,
    res,
    heartbeat,
  };
  clients.add(client);

  req.on('close', cleanup);
  req.on('error', cleanup);
  res.on('close', cleanup);
}

/**
 * Broadcasts a lightweight, non-PII invalidation event to all connected clients.
 * Never includes sensitive identifiers (order codes, ticket codes, user PII).
 */
export function emitRealtimeEvent(
  type: RealtimeEventType,
  _meta: Record<string, string | number | boolean | null | undefined> = {}
): void {
  const payload = JSON.stringify({
    type,
    at: Date.now(),
  });
  const message = `event: ${type}\ndata: ${payload}\n\n`;

  for (const client of clients) {
    try {
      client.res.write(message);
    } catch {
      clearInterval(client.heartbeat);
      clients.delete(client);
    }
  }
}
