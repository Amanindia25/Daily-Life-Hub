import { Alert, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getRingtone, ringtoneChannelId } from './ringtones';
import { isNotificationsSupported } from './notifications';
import { fromKey } from '../utils/date';

export const ALARM_TYPES = [
  { key: 'daily', label: 'Daily', icon: 'repeat', hint: 'Rings every day at this time' },
  { key: 'date', label: 'Fixed Date', icon: 'calendar', hint: 'Rings once on the chosen date' },
  { key: 'once', label: 'Fixed Time', icon: 'time', hint: 'Rings once at the next occurrence of this time' },
];

export function formatTime(hour, minute) {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return { time: `${String(h12).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, period: hour < 12 ? 'AM' : 'PM' };
}

/** When a one-time alarm should fire. Returns null for daily alarms. */
export function computeFireDate(alarm) {
  if (alarm.type === 'daily') return null;
  if (alarm.type === 'date') {
    const d = fromKey(alarm.date);
    d.setHours(alarm.hour, alarm.minute, 0, 0);
    return d;
  }
  const d = new Date();
  d.setHours(alarm.hour, alarm.minute, 0, 0);
  if (d <= new Date()) d.setDate(d.getDate() + 1);
  return d;
}

/** The next moment this alarm rings, or null if it never will again. */
export function nextRing(alarm) {
  if (!alarm.enabled) return null;
  if (alarm.type === 'daily') {
    const d = new Date();
    d.setHours(alarm.hour, alarm.minute, 0, 0);
    if (d <= new Date()) d.setDate(d.getDate() + 1);
    return d;
  }
  const fireAt = alarm.fireAt ? new Date(alarm.fireAt) : null;
  return fireAt && fireAt > new Date() ? fireAt : null;
}

export function timeUntil(date) {
  const mins = Math.max(1, Math.round((date - new Date()) / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/** Asks for notification + exact alarm permission (Android 12+). Never blocks saving. */
export async function ensureAlarmPermissions() {
  if (!isNotificationsSupported) return;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const res = await Notifications.requestPermissionsAsync();
    if (res.status !== 'granted') {
      Alert.alert('Notifications are off', 'Alarms cannot ring until notifications are allowed in Settings.');
      return;
    }
  }
  if (Platform.OS !== 'android') return;
  try {
    const exact = await Notifications.getExactAlarmPermissionsAsync();
    if (exact.granted) return;
    await new Promise((resolve) =>
      Alert.alert(
        'Allow exact alarms',
        'To ring exactly on time, Daily Life Hub needs the "Alarms & reminders" permission.',
        [
          { text: 'Not now', style: 'cancel', onPress: resolve },
          {
            text: 'Open settings',
            onPress: () => Notifications.requestExactAlarmPermissionsAsync().finally(resolve),
          },
        ]
      )
    );
  } catch (error) {
    console.warn('Exact alarm permission check failed:', error);
  }
}

/** Schedules the alarm notification. Returns { notificationId, fireAt } or null if it is in the past. */
export async function scheduleAlarm(alarm) {
  if (!isNotificationsSupported) return { notificationId: null, fireAt: null };
  const ringtone = getRingtone(alarm.ringtone);
  const channelId = ringtoneChannelId(ringtone.key);
  const { time, period } = formatTime(alarm.hour, alarm.minute);

  let trigger;
  let fireAt = null;
  if (alarm.type === 'daily') {
    trigger = {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: alarm.hour,
      minute: alarm.minute,
      channelId,
      delivery: 'alarmClock',
    };
  } else {
    const date = computeFireDate(alarm);
    if (date <= new Date()) return null;
    fireAt = date.toISOString();
    trigger = { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId, delivery: 'alarmClock' };
  }

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: `⏰ ${alarm.label || 'Alarm'}`,
      body: `It's ${time} ${period}`,
      sound: `${ringtone.key}.wav`,
      priority: Notifications.AndroidNotificationPriority.MAX,
      data: { type: 'alarm', alarmId: alarm.id, ringtone: ringtone.key, label: alarm.label || 'Alarm' },
    },
    trigger,
  });
  return { notificationId, fireAt };
}

export async function cancelAlarm(notificationId) {
  if (!notificationId || !isNotificationsSupported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.warn('Cancel alarm failed:', error);
  }
}

/** Re-rings an alarm after `minutes` (used by Snooze). */
export async function snoozeAlarm({ label, ringtone }, minutes = 5) {
  if (!isNotificationsSupported) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `⏰ ${label} (snoozed)`,
      body: `Snoozed for ${minutes} minutes`,
      sound: `${getRingtone(ringtone).key}.wav`,
      priority: Notifications.AndroidNotificationPriority.MAX,
      data: { type: 'alarm', label, ringtone },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(Date.now() + minutes * 60000),
      channelId: ringtoneChannelId(getRingtone(ringtone).key),
      delivery: 'alarmClock',
    },
  });
}
