import { useEffect, useState } from 'react';
import { Alert, Platform, Switch } from 'react-native';

import { Button, Card, Heading, Row, Screen, T } from '@/components/ui';
import { useAuth, useClient } from '@/lib/auth';
import { timeAgo } from '@/lib/day';
import { healthAvailable, requestHealthAccess } from '@/lib/health';
import {
  loadHealthState,
  saveHealthState,
  syncHealth as runHealthSync,
  type HealthState,
} from '@/lib/health-sync';
import { flush, pendingCount, subscribe } from '@/lib/queue';

export default function SettingsScreen() {
  const { session, signOut } = useAuth();
  const client = useClient();
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [health, setHealth] = useState<HealthState>({ on: false, lastSync: null });
  const [healthBusy, setHealthBusy] = useState(false);
  const [healthNote, setHealthNote] = useState<string | null>(null);

  useEffect(() => {
    pendingCount().then(setPending);
    loadHealthState().then(setHealth);
    return subscribe(setPending);
  }, []);

  async function saveHealth(h: HealthState) {
    setHealth(h);
    await saveHealthState(h);
  }

  /** Reads the last 14 days from Apple Health and sends them to the server. */
  async function syncHealth() {
    setHealthBusy(true);
    setHealthNote(null);
    try {
      const r = await runHealthSync(client);
      setHealth(await loadHealthState());
      setHealthNote(`Updated ${r.days} days of steps and sleep, ${r.weights} weigh-ins.`);
    } catch (e) {
      setHealthNote(e instanceof Error ? e.message : 'Apple Health sync failed');
    } finally {
      setHealthBusy(false);
    }
  }

  async function toggleHealth(on: boolean) {
    if (!on) return saveHealth({ ...health, on: false });
    const ok = await requestHealthAccess().catch(() => false);
    if (!ok) {
      setHealthNote('Allow Shreddy in the Health app under Sharing → Apps.');
      return;
    }
    await syncHealth();
  }

  return (
    <Screen>
      <Heading title="Settings" />

      <Card>
        <T bold>Server</T>
        <T tone="muted" selectable>
          {session?.serverUrl}
        </T>
        <Button
          variant="secondary"
          title="Sign out of this phone"
          onPress={() =>
            Alert.alert('Sign out?', 'Your data stays on the server.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Sign out', style: 'destructive', onPress: signOut },
            ])
          }
        />
      </Card>

      <Card>
        <T bold>Offline changes</T>
        <T tone="muted">
          {pending === 0
            ? 'Everything is synced.'
            : `${pending} change${pending === 1 ? '' : 's'} saved on this phone, waiting to sync.`}
        </T>
        {pending > 0 ? (
          <Button
            small
            title="Sync now"
            busy={syncing}
            onPress={async () => {
              setSyncing(true);
              await flush(client);
              setSyncing(false);
            }}
          />
        ) : null}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T bold>Apple Health</T>
          {Platform.OS === 'ios' && healthAvailable() ? (
            <Switch value={health.on} onValueChange={toggleHealth} disabled={healthBusy} />
          ) : null}
        </Row>
        {Platform.OS === 'ios' && healthAvailable() ? (
          <>
            <T size={13} tone="muted">
              Reads steps, sleep and weight (read only). Shreddy never writes to Health.
            </T>
            {health.on ? (
              <>
                <T size={13} tone="muted">
                  {health.lastSync ? `Last synced ${timeAgo(health.lastSync)}` : 'Not synced yet'}
                </T>
                <Button small variant="secondary" title="Sync now" busy={healthBusy} onPress={syncHealth} />
              </>
            ) : null}
          </>
        ) : (
          <T size={13} tone="muted">Only available in the iPhone app.</T>
        )}
        {healthNote ? <T size={13}>{healthNote}</T> : null}
      </Card>

      <T size={12} tone="muted" style={{ textAlign: 'center' }}>
        Goals, recipes, plans, habits and backups are managed on the website.
      </T>
    </Screen>
  );
}
