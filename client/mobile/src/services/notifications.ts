import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
// Enums imported by name: eslint-plugin-import cannot see them through the namespace import.
import { AndroidAudioUsage, AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { RINGTONES, ringtoneChannelId } from '../modules/alarm/services/ringtones';

export const TODO_CHANNEL_ID = 'todo-updates';
export const isNotificationsSupported = Platform.OS !== 'web';

if (isNotificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      // Alarms that fire while the app is open are shown by the in-app ringing screen instead.
      const isAlarm = notification.request.content.data?.type === 'alarm';
      return {
        shouldShowBanner: !isAlarm,
        shouldShowList: true,
        shouldPlaySound: !isAlarm,
        shouldSetBadge: false,
      };
    },
  });
}

export async function initNotifications(): Promise<void> {
  if (!isNotificationsSupported) return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(TODO_CHANNEL_ID, {
        name: 'Todo updates',
        importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 120, 200],
        lightColor: '#6C5CE7',
      });
      // Android ties a sound to a channel, so every ringtone gets its own alarm channel.
      await Promise.all(
        RINGTONES.map((r: { key: string; label: string }) =>
          Notifications.setNotificationChannelAsync(ringtoneChannelId(r.key), {
            name: `Alarm · ${r.label}`,
            importance: AndroidImportance.MAX,
            sound: `${r.key}.wav`,
            vibrationPattern: [0, 600, 400, 600, 400, 600],
            lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
            bypassDnd: true,
            audioAttributes: { usage: AndroidAudioUsage.ALARM },
          })
        )
      );
    }
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') await Notifications.requestPermissionsAsync();
  } catch (error) {
    console.warn('Notification setup failed:', error);
  }
}

export async function notify(title: string, body: string): Promise<void> {
  if (!isNotificationsSupported) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: Platform.OS === 'android' ? { channelId: TODO_CHANNEL_ID } : null,
    });
  } catch (error) {
    console.warn('Notification failed:', error);
  }
}
