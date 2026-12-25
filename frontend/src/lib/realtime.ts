import { useEffect, useRef } from 'react';

export type RealtimeEventType =
  | 'repair_updated'
  | 'order_updated'
  | 'product_updated';

export interface RealtimeEventPayload {
  type: RealtimeEventType;
  at: number;
  id?: string;
  ticket_code?: string;
  order_code?: string;
  action?: string;
}

type Listener = (payload: RealtimeEventPayload) => void;

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(
  /\/$/,
  ''
);

const ALL_EVENT_TYPES: RealtimeEventType[] = [
  'repair_updated',
  'order_updated',
  'product_updated',
];

let eventSource: EventSource | null = null;
let subscriberCount = 0;
const listenersByType = new Map<RealtimeEventType, Set<Listener>>();

function ensureEventSource(): void {
  if (eventSource || typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return;
  }

  const es = new EventSource(`${API_BASE}/events`, { withCredentials: true });
  eventSource = es;

  for (const type of ALL_EVENT_TYPES) {
    es.addEventListener(type, (evt) => {
      const listeners = listenersByType.get(type);
      if (!listeners || listeners.size === 0) return;

      let payload: RealtimeEventPayload = { type, at: Date.now() };
      try {
        payload = JSON.parse((evt as MessageEvent<string>).data) as RealtimeEventPayload;
      } catch {
        // Keep fallback payload
      }

      for (const listener of listeners) {
        listener(payload);
      }
    });
  }
}

function releaseEventSource(): void {
  if (subscriberCount <= 0 && eventSource) {
    eventSource.close();
    eventSource = null;
    subscriberCount = 0;
  }
}

export function useRealtimeEvent(
  eventTypes: RealtimeEventType[],
  onEvent: (payload: RealtimeEventPayload) => void
): void {
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  const key = eventTypes.join(',');

  useEffect(() => {
    const types = key ? (key.split(',') as RealtimeEventType[]) : [];
    if (types.length === 0) return;

    const handler: Listener = (payload) => {
      callbackRef.current(payload);
    };

    subscriberCount += 1;
    for (const type of types) {
      let set = listenersByType.get(type);
      if (!set) {
        set = new Set();
        listenersByType.set(type, set);
      }
      set.add(handler);
    }

    ensureEventSource();

    return () => {
      for (const type of types) {
        listenersByType.get(type)?.delete(handler);
      }
      subscriberCount -= 1;
      releaseEventSource();
    };
  }, [key]);
}
