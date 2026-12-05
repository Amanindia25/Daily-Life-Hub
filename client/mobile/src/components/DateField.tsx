import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import { formatDate, fromKey, todayKey, toKey, type DateKey } from '../utils/date';

export interface DateFieldProps {
  /** "YYYY-MM-DD" or null */
  value: DateKey | null | undefined;
  /** receives a "YYYY-MM-DD" key */
  onChange: (key: DateKey) => void;
  placeholder?: string;
  /** highlight the pill; defaults to whether a value is set */
  active?: boolean;
  style?: StyleProp<ViewStyle>;
  /** turns the key into the label (default: formatDate, e.g. "Today") */
  formatter?: (key: DateKey) => string;
  minimumDate?: Date;
  maximumDate?: Date;
}

/**
 * A pill-shaped button that opens a native date picker.
 * value: "YYYY-MM-DD" or null. onChange receives a "YYYY-MM-DD" key.
 */
export default function DateField({
  value,
  onChange,
  placeholder = 'Pick date',
  active,
  style,
  formatter = formatDate,
  minimumDate,
  maximumDate,
}: DateFieldProps) {
  const [iosOpen, setIosOpen] = useState(false);
  const current = value ? fromKey(value) : fromKey(todayKey());

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        minimumDate,
        maximumDate,
        onValueChange: (_event, date) => date && onChange(toKey(date)),
      });
    } else {
      setIosOpen(true);
    }
  };

  const highlighted = active ?? !!value;

  return (
    <>
      <Pressable
        onPress={open}
        style={({ pressed }) => [
          styles.pill,
          highlighted && styles.pillActive,
          pressed && { opacity: 0.7 },
          style,
        ]}
      >
        <Ionicons name="calendar-outline" size={16} color={highlighted ? colors.primary : colors.textMuted} />
        <Text style={[styles.label, highlighted && styles.labelActive]} numberOfLines={1}>
          {value ? formatter(value) : placeholder}
        </Text>
      </Pressable>

      {Platform.OS !== 'android' && (
        <Modal visible={iosOpen} transparent animationType="fade" onRequestClose={() => setIosOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setIosOpen(false)}>
            <View style={styles.sheet}>
              <DateTimePicker
                value={current}
                mode="date"
                display="inline"
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                accentColor={colors.primary}
                onValueChange={(_e, date) => date && onChange(toKey(date))}
              />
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
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.primarySoft, borderColor: colors.primaryLight },
  label: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  labelActive: { color: colors.primary },
  backdrop: { flex: 1, backgroundColor: 'rgba(20,16,50,0.45)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 12, maxWidth: 420, width: '100%', alignSelf: 'center' },
  done: { alignSelf: 'flex-end', paddingHorizontal: 16, paddingVertical: 10 },
  doneText: { color: colors.primary, fontWeight: '700', fontSize: 16 },
});
