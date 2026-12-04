import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, ToastAndroid } from 'react-native';
import { alarmStore } from '../services/storage';
import { cancelAlarm, ensureAlarmPermissions, formatTime, nextRing, scheduleAlarm, timeUntil } from '../services/alarms';

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function toast(message) {
  if (Platform.OS === 'android') ToastAndroid.show(message, ToastAndroid.SHORT);
}

function announce(alarm) {
  const next = nextRing(alarm);
  if (next) toast(`Alarm set for ${timeUntil(next)} from now`);
}

// One-time alarms whose time has passed are switched off.
function expire(alarms) {
  const now = new Date();
  return alarms.map((a) =>
    a.enabled && a.type !== 'daily' && a.fireAt && new Date(a.fireAt) <= now
      ? { ...a, enabled: false, notificationId: null }
      : a
  );
}

export function useAlarms() {
  const [alarms, setAlarms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    alarmStore.load().then((data) => {
      setAlarms(expire(data));
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!loading) alarmStore.save(alarms);
  }, [alarms, loading]);

  // Re-check expiry every minute while the screen is mounted.
  useEffect(() => {
    const timer = setInterval(() => setAlarms((prev) => {
      const next = expire(prev);
      return next.some((a, i) => a !== prev[i]) ? next : prev;
    }), 60000);
    return () => clearInterval(timer);
  }, []);

  const schedule = async (alarm) => {
    const result = await scheduleAlarm(alarm);
    if (!result) {
      const { time, period } = formatTime(alarm.hour, alarm.minute);
      Alert.alert('Time has passed', `${alarm.date} at ${time} ${period} is in the past. Please pick a future date or time.`);
      return null;
    }
    return { ...alarm, enabled: true, notificationId: result.notificationId, fireAt: result.fireAt };
  };

  /** Returns true when the alarm was saved. */
  const addAlarm = useCallback(async (data) => {
    await ensureAlarmPermissions();
    const scheduled = await schedule({ ...data, id: makeId(), createdAt: new Date().toISOString() });
    if (!scheduled) return false;
    setAlarms((prev) => [...prev, scheduled]);
    announce(scheduled);
    return true;
  }, []);

  const updateAlarm = useCallback(
    async (id, data) => {
      const current = alarms.find((a) => a.id === id);
      if (!current) return false;
      await cancelAlarm(current.notificationId);
      const scheduled = await schedule({ ...current, ...data });
      if (!scheduled) return false;
      setAlarms((prev) => prev.map((a) => (a.id === id ? scheduled : a)));
      announce(scheduled);
      return true;
    },
    [alarms]
  );

  const toggleAlarm = useCallback(
    async (id) => {
      const current = alarms.find((a) => a.id === id);
      if (!current) return;
      if (current.enabled) {
        await cancelAlarm(current.notificationId);
        setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: false, notificationId: null } : a)));
        toast('Alarm turned off');
        return;
      }
      await ensureAlarmPermissions();
      const scheduled = await schedule(current);
      if (!scheduled) return;
      setAlarms((prev) => prev.map((a) => (a.id === id ? scheduled : a)));
      announce(scheduled);
    },
    [alarms]
  );

  const deleteAlarm = useCallback(
    async (id) => {
      const current = alarms.find((a) => a.id === id);
      if (!current) return;
      await cancelAlarm(current.notificationId);
      setAlarms((prev) => prev.filter((a) => a.id !== id));
      toast('Alarm deleted');
    },
    [alarms]
  );

  return { alarms, loading, addAlarm, updateAlarm, toggleAlarm, deleteAlarm };
}
