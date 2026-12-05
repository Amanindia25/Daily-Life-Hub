import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import { useRingtonePlayer } from '../hooks/useRingtonePlayer';
import { snoozeAlarm, formatTime, type RingingAlarm } from '../services/alarms';
import { isNotificationsSupported } from '../../../services/notifications';
import { colors, gradient, radius } from '../../../theme';

/**
 * Full-screen ringing view shown when an alarm fires while the app is open
 * (or when the user taps an alarm notification). Loops the ringtone until dismissed.
 */
export default function AlarmRinger() {
  const [ringing, setRinging] = useState<RingingAlarm | null>(null);
  const player = useRingtonePlayer();
  const [shake] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!isNotificationsSupported) return undefined;
    const handle = (notification: Notifications.Notification) => {
      const data = notification.request.content.data;
      if (data?.type === 'alarm') {
        setRinging({
          label: typeof data.label === 'string' && data.label ? data.label : 'Alarm',
          ringtone: typeof data.ringtone === 'string' ? data.ringtone : undefined,
        });
      }
    };
    const received = Notifications.addNotificationReceivedListener(handle);
    // Tapping the notification while it is still fresh (under 1 minute) opens the ringing screen.
    const response = Notifications.addNotificationResponseReceivedListener((res) => {
      if (Date.now() - res.notification.date < 60000) handle(res.notification);
    });
    return () => {
      received.remove();
      response.remove();
    };
  }, []);

  useEffect(() => {
    if (!ringing) {
      player.stop();
      return undefined;
    }
    player.play(ringing.ringtone, { loop: true });
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shake, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 90, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 90, useNativeDriver: true }),
        Animated.delay(500),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [ringing]); // eslint-disable-line react-hooks/exhaustive-deps

  const dismiss = () => {
    player.stop();
    setRinging(null);
    Notifications.dismissAllNotificationsAsync().catch(() => {});
  };

  const snooze = () => {
    if (ringing) snoozeAlarm(ringing, 5);
    dismiss();
  };

  const now = new Date();
  const { time, period } = formatTime(now.getHours(), now.getMinutes());
  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ['-15deg', '15deg'] });

  return (
    <Modal visible={!!ringing} animationType="fade" onRequestClose={dismiss} statusBarTranslucent>
      <LinearGradient colors={gradient} style={styles.screen}>
        <Animated.View style={[styles.iconWrap, { transform: [{ rotate }] }]}>
          <Ionicons name="alarm" size={88} color={colors.white} />
        </Animated.View>
        <Text style={styles.time}>
          {time} <Text style={styles.period}>{period}</Text>
        </Text>
        <Text style={styles.label}>{ringing?.label}</Text>

        <View style={styles.buttons}>
          <Pressable style={({ pressed }) => [styles.btn, styles.snooze, pressed && { opacity: 0.8 }]} onPress={snooze}>
            <Ionicons name="moon" size={20} color={colors.white} />
            <Text style={styles.snoozeText}>Snooze 5 min</Text>
          </Pressable>
          <Pressable style={({ pressed }) => [styles.btn, styles.stop, pressed && { opacity: 0.85 }]} onPress={dismiss}>
            <Ionicons name="stop-circle" size={22} color={colors.primary} />
            <Text style={styles.stopText}>Stop</Text>
          </Pressable>
        </View>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  iconWrap: { width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  time: { fontSize: 64, fontWeight: '800', color: colors.white },
  period: { fontSize: 24, fontWeight: '700' },
  label: { fontSize: 22, fontWeight: '600', color: 'rgba(255,255,255,0.92)', marginTop: 8, textAlign: 'center' },
  buttons: { width: '100%', maxWidth: 400, gap: 14, marginTop: 56 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 18, borderRadius: radius.pill },
  snooze: { backgroundColor: 'rgba(255,255,255,0.22)' },
  snoozeText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  stop: { backgroundColor: colors.white },
  stopText: { color: colors.primary, fontSize: 17, fontWeight: '800' },
});
