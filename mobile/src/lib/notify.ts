import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Rest timer: a local notification so it still goes off when the phone is locked. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let asked = false;

async function allowed() {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (asked || !current.canAskAgain) return false;
  asked = true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function scheduleRestDone(seconds: number): Promise<string | null> {
  if (!(await allowed())) return null;
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Rest over', body: 'Time for your next set.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds },
  });
}

export async function cancelNotification(id: string | null) {
  if (id) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}
