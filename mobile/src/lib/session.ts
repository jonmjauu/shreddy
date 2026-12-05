import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Where the app keeps its server URL and device token. The token lives in the iOS Keychain. */
export type Session = { serverUrl: string; token: string };

const KEY = 'shreddy.session';

export async function loadSession(): Promise<Session | null> {
  const raw =
    Platform.OS === 'web' ? await AsyncStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Session;
    return s.serverUrl && s.token ? s : null;
  } catch {
    return null;
  }
}

export async function saveSession(s: Session | null) {
  if (Platform.OS === 'web') {
    if (s) await AsyncStorage.setItem(KEY, JSON.stringify(s));
    else await AsyncStorage.removeItem(KEY);
    return;
  }
  if (s) await SecureStore.setItemAsync(KEY, JSON.stringify(s));
  else await SecureStore.deleteItemAsync(KEY);
}

/** "shreddy.example.com" → "https://shreddy.example.com", trailing slashes removed. */
export function normaliseUrl(input: string) {
  let url = input.trim().replace(/\/+$/, '');
  if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
  return url;
}
