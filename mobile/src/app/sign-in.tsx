import * as Device from 'expo-device';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Field, T } from '@/components/ui';
import { ApiError, ping, signIn } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { normaliseUrl } from '@/lib/session';
import { Space, useColors } from '@/lib/theme';

/** Connect the app to your own Shreddy server (the same one the website runs on). */
export default function SignInScreen() {
  const c = useColors();
  const auth = useAuth();
  const [url, setUrl] = useState('');
  const [password, setPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const serverUrl = normaliseUrl(url);
    if (!serverUrl) return setError('Enter your Shreddy address');
    setBusy(true);
    setError(null);
    try {
      if (needsPassword === null) {
        const info = await ping(serverUrl);
        setUrl(serverUrl);
        if (info.passwordRequired) {
          setNeedsPassword(true);
          return;
        }
      }
      const deviceName = Device.deviceName ?? Device.modelName ?? 'iPhone';
      const token = await signIn(serverUrl, password, deviceName);
      await auth.signIn({ serverUrl, token });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.wrap}>
        <View style={{ gap: Space.xs }}>
          <T size={34} bold>
            Shreddy
          </T>
          <T tone="muted">Sign in to your own Shreddy server. Your data stays there.</T>
        </View>
        <Card>
          <Field
            label="Server address"
            placeholder="shreddy.example.com"
            value={url}
            onChangeText={(v) => {
              setUrl(v);
              setNeedsPassword(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            textContentType="URL"
            returnKeyType="next"
            onSubmitEditing={submit}
          />
          {needsPassword ? (
            <Field
              label="Password (APP_PASSWORD on the server)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoFocus
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />
          ) : null}
          {error ? <T tone="danger">{error}</T> : null}
          <Button
            title={needsPassword ? 'Sign in' : 'Connect'}
            onPress={submit}
            busy={busy}
            disabled={!url.trim()}
          />
        </Card>
        <T size={13} tone="muted">
          You can remove this phone any time under Settings → Connected apps on the website.
        </T>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'center', padding: Space.xl, gap: Space.lg },
});
