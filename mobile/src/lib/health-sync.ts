import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Client } from './api';
import { readHealthDays } from './health';

/** Apple Health sync state, kept on the phone. */
export type HealthState = { on: boolean; lastSync: string | null };

const KEY = 'shreddy.health';
const EVERY_MS = 60 * 60 * 1000;

export async function loadHealthState(): Promise<HealthState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HealthState) : { on: false, lastSync: null };
  } catch {
    return { on: false, lastSync: null };
  }
}

export async function saveHealthState(s: HealthState) {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}

/** Reads the last two weeks from Apple Health and sends them to the server. */
export async function syncHealth(client: Client) {
  const days = await readHealthDays(14);
  const r = await client.importHealth(days);
  await saveHealthState({ on: true, lastSync: new Date().toISOString() });
  return r;
}

/** Called when the app opens: syncs at most once an hour, quietly. */
export async function syncHealthIfDue(client: Client) {
  const s = await loadHealthState();
  if (!s.on) return;
  if (s.lastSync && Date.now() - Date.parse(s.lastSync) < EVERY_MS) return;
  await syncHealth(client).catch(() => {});
}
