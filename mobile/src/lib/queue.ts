import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';

import type { Client } from './api';
import type { OfflineOp } from './types';

/**
 * Offline queue. Anything logged without a connection is kept on the phone and replayed to
 * POST /api/v1/sync. The server records each op id, so a retry never logs anything twice.
 */
const KEY = 'shreddy.queue';

type Listener = (pending: number) => void;
const listeners = new Set<Listener>();
let flushing: Promise<number> | null = null;

async function read(): Promise<OfflineOp[]> {
  const raw = await AsyncStorage.getItem(KEY);
  try {
    return raw ? (JSON.parse(raw) as OfflineOp[]) : [];
  } catch {
    return [];
  }
}

async function write(ops: OfflineOp[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(ops));
  listeners.forEach((l) => l(ops.length));
}

type NewOp = OfflineOp extends infer O ? (O extends OfflineOp ? Omit<O, 'id'> : never) : never;

export async function enqueue(op: NewOp) {
  const ops = await read();
  ops.push({ ...op, id: randomUUID() } as OfflineOp);
  await write(ops);
}

export async function pendingCount() {
  return (await read()).length;
}

export function subscribe(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Sends queued ops. Returns how many the server took. Safe to call often. */
export function flush(client: Client): Promise<number> {
  flushing ??= (async () => {
    try {
      const ops = await read();
      if (!ops.length) return 0;
      const { done, rejected } = await client.sync(ops.slice(0, 500));
      const gone = new Set([...done, ...rejected]);
      // Re-read: something may have been queued while the request was in flight.
      await write((await read()).filter((o) => !gone.has(o.id)));
      return done.length;
    } catch {
      return 0; // still offline; try again later
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}
