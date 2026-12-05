import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateField from '../../../components/DateField';
import TimeField from '../../../components/TimeField';
import { colors, radius } from '../../../theme';
import { toKey, todayKey, type DateKey } from '../../../utils/date';
import type { KhataEntryInput } from '../../../hooks/useFinanceLedger';
import type { KhataAccount, KhataType, TimeOfDay } from '../lenden.types';

function currentTime(): TimeOfDay {
  const now = new Date();
  return { hour: now.getHours(), minute: now.getMinutes() };
}

function tomorrowKey(): DateKey {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return toKey(tomorrow);
}

export interface KhataEntryModalProps {
  visible: boolean;
  onClose: () => void;
  /** may throw (or reject) with a readable message; the modal shows it */
  onSave: (data: KhataEntryInput) => void | Promise<void>;
}

export default function KhataEntryModal({ visible, onClose, onSave }: KhataEntryModalProps) {
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<KhataType>('borrowed');
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [account, setAccount] = useState<KhataAccount>('cash');
  const [date, setDate] = useState<DateKey>(todayKey());
  const [time, setTime] = useState<TimeOfDay>(currentTime);
  const [dueDate, setDueDate] = useState<DateKey>(tomorrowKey());
  const [dueTime, setDueTime] = useState<TimeOfDay>({ hour: 9, minute: 0 });
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setType('borrowed');
    setAmount('');
    setName('');
    setContact('');
    setAccount('cash');
    setDate(todayKey());
    setTime(currentTime());
    setDueDate(tomorrowKey());
    setDueTime({ hour: 9, minute: 0 });
  };

  const close = () => {
    if (!saving) onClose();
  };

  const save = async () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      Alert.alert('Amount required', 'Enter an amount greater than zero.');
      return;
    }
    if (!name.trim()) {
      Alert.alert('Name required', 'Enter the other person’s name.');
      return;
    }
    const digits = contact.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      Alert.alert('Contact number required', 'Enter a contact number with 7 to 15 digits.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        type,
        amount: value,
        name: name.trim(),
        contact: contact.trim(),
        account,
        date,
        time,
        dueDate,
        dueTime,
      });
      reset();
      onClose();
    } catch (error) {
      Alert.alert('Could not save Khata entry', (error instanceof Error && error.message) || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const borrowed = type === 'borrowed';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom, maxHeight: '94%' }]}>
          <View style={styles.handle} />
          <Text style={styles.heading}>New Khata entry</Text>
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Entry type</Text>
            <View style={styles.segment}>
              {([
                { key: 'borrowed', label: 'I borrowed' },
                { key: 'lent', label: 'I lent' },
              ] as const).map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => setType(item.key)}
                  style={[styles.segmentButton, type === item.key && styles.segmentButtonActive]}
                >
                  <Text style={[styles.segmentText, type === item.key && styles.segmentTextActive]}>{item.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Amount (₹) *</Text>
            <TextInput
              style={styles.input}
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              maxLength={14}
            />

            <Text style={styles.label}>{borrowed ? 'Borrowed from *' : 'Given to *'}</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Person's name"
              placeholderTextColor={colors.textMuted}
              maxLength={80}
            />

            <Text style={styles.label}>Contact number *</Text>
            <TextInput
              style={styles.input}
              value={contact}
              onChangeText={setContact}
              placeholder="Phone number"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              maxLength={20}
            />

            <Text style={styles.label}>{borrowed ? 'Received by' : 'Given by'}</Text>
            <View style={styles.segment}>
              {([
                { key: 'cash', label: 'Cash' },
                { key: 'online', label: 'Online · Bank' },
              ] as const).map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => setAccount(item.key)}
                  style={[styles.segmentButton, account === item.key && styles.segmentButtonActive]}
                >
                  <Text style={[styles.segmentText, account === item.key && styles.segmentTextActive]}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.hint}>Khata entries are tracked separately from Money balances.</Text>

            <Text style={styles.label}>Transaction date</Text>
            <DateField value={date} onChange={setDate} />
            <Text style={styles.label}>Transaction time</Text>
            <TimeField hour={time.hour} minute={time.minute} onChange={(hour, minute) => setTime({ hour, minute })} compact />

            <Text style={styles.label}>{borrowed ? 'Return by date' : 'Expected back by date'}</Text>
            <DateField value={dueDate} onChange={setDueDate} />
            <Text style={styles.label}>{borrowed ? 'Return by time' : 'Expected by time'}</Text>
            <TimeField
              hour={dueTime.hour}
              minute={dueTime.minute}
              onChange={(hour, minute) => setDueTime({ hour, minute })}
              compact
            />
          </ScrollView>

          <View style={styles.buttons}>
            <Pressable style={[styles.button, styles.cancel]} onPress={close} disabled={saving}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.button, styles.save]} onPress={save} disabled={saving}>
              {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>Save entry</Text>}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20,16,50,0.45)' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 20,
    paddingTop: 10,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 12 },
  heading: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 8 },
  form: { gap: 10, paddingBottom: 14 },
  label: { fontSize: 13, fontWeight: '700', color: colors.textMuted, marginTop: 4 },
  input: { fontSize: 16, color: colors.text, backgroundColor: colors.background, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  hint: { fontSize: 12, color: colors.textMuted },
  segment: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: radius.md, padding: 4, gap: 4 },
  segmentButton: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, paddingVertical: 10, borderRadius: radius.sm },
  segmentButtonActive: { backgroundColor: colors.primary },
  segmentText: { color: colors.textMuted, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  segmentTextActive: { color: colors.white },
  buttons: { flexDirection: 'row', gap: 12, paddingTop: 10 },
  button: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
  cancel: { backgroundColor: colors.background },
  cancelText: { color: colors.textMuted, fontWeight: '700', fontSize: 15 },
  save: { backgroundColor: colors.primary },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
