import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import { formatTime } from '../utils/date';

export interface TimeFieldProps {
  /** 0-23 */
  hour: number;
  /** 0-59 */
  minute: number;
  onChange: (hour: number, minute: number) => void;
  /** small pill instead of the large clock face */
  compact?: boolean;
}

/** Large tappable clock face that opens the native time picker. value: { hour, minute } */
export default function TimeField({ hour, minute, onChange, compact = false }: TimeFieldProps) {
  const [iosOpen, setIosOpen] = useState(false);
  const value = new Date();
  value.setHours(hour, minute, 0, 0);
  const { time, period } = formatTime(hour, minute);

  const handle = (date: Date | undefined) => date && onChange(date.getHours(), date.getMinutes());

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value, mode: 'time', is24Hour: false, onValueChange: (_e, d) => handle(d) });
    } else {
      setIosOpen(true);
    }
  };

  return (
    <>
      <Pressable
        onPress={open}
        style={({ pressed }) => [compact ? styles.compactClock : styles.clock, pressed && { opacity: 0.8 }]}
      >
        {compact ? (
          <>
            <Ionicons name="time-outline" size={16} color={colors.primary} />
            <Text style={styles.compactTime}>{time} {period}</Text>
          </>
        ) : (
          <>
            <Text style={styles.time}>{time}</Text>
            <Text style={styles.period}>{period}</Text>
            <Text style={styles.hint}>Tap to change time</Text>
          </>
        )}
      </Pressable>

      {Platform.OS !== 'android' && (
        <Modal visible={iosOpen} transparent animationType="fade" onRequestClose={() => setIosOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setIosOpen(false)}>
            <View style={styles.sheet}>
              <DateTimePicker value={value} mode="time" display="spinner" onValueChange={(_e, d) => handle(d)} />
              <Pressable style={styles.done} onPress={() => setIosOpen(false)}>
                <Text style={styles.doneText}>Done</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  clock: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    paddingVertical: 16,
  },
  compactClock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  compactTime: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  time: { fontSize: 52, fontWeight: '800', color: colors.primary, letterSpacing: 2 },
  period: { fontSize: 16, fontWeight: '700', color: colors.primaryDark, marginTop: -4 },
  hint: { fontSize: 12, color: colors.textMuted, marginTop: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(20,16,50,0.45)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 12, maxWidth: 420, width: '100%', alignSelf: 'center' },
  done: { alignSelf: 'flex-end', paddingHorizontal: 16, paddingVertical: 10 },
  doneText: { color: colors.primary, fontWeight: '700', fontSize: 16 },
});
