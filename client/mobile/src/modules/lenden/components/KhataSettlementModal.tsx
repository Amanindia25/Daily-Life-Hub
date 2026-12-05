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
import { todayKey, type DateKey } from '../../../utils/date';
import { formatMoney, getOutstanding } from '../../../utils/finance';
import type { SettlementInput } from '../../../hooks/useFinanceLedger';
import type { KhataAccount, KhataEntry, TimeOfDay } from '../lenden.types';

function currentTime(): TimeOfDay {
  const now = new Date();
  return { hour: now.getHours(), minute: now.getMinutes() };
}

export interface KhataSettlementModalProps {
  /** the entry being settled; the modal is hidden while null */
  entry: KhataEntry | null;
  onClose: () => void;
  /** may throw (or reject) with a readable message; the modal shows it */
  onSave: (id: string, data: SettlementInput) => void | Promise<void>;
}

export default function KhataSettlementModal({ entry, onClose, onSave }: KhataSettlementModalProps) {
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState(() => (entry ? String(getOutstanding(entry)) : ''));
  const [account, setAccount] = useState<KhataAccount>('cash');
  const [date, setDate] = useState<DateKey>(todayKey());
  const [time, setTime] = useState<TimeOfDay>(currentTime);
  const [saving, setSaving] = useState(false);
  const outstanding = entry ? getOutstanding(entry) : 0;
  const borrowed = entry?.type === 'borrowed';

  const close = () => {
    if (!saving) onClose();
  };

  const save = async () => {
    const value = Number(amount);
    // Without an entry, outstanding is 0 so every amount fails this check anyway.
    if (!entry || !Number.isFinite(value) || value <= 0 || value > outstanding) {
      Alert.alert('Check the amount', `Enter an amount up to ${formatMoney(outstanding)}.`);
      return;
    }
    setSaving(true);
    try {
      await onSave(entry.id, { amount: value, account, date, time });
      onClose();
    } catch (error) {
      Alert.alert('Could not save payment', (error instanceof Error && error.message) || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={!!entry} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={styles.handle} />
          <Text style={styles.heading}>{borrowed ? 'Record repayment' : 'Record money received'}</Text>
          <Text style={styles.balance}>Remaining: {formatMoney(outstanding)}</Text>
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>{borrowed ? 'Amount paid back (₹)' : 'Amount received (₹)'}</Text>
            <TextInput
              style={styles.input}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              maxLength={14}
            />

            <Text style={styles.label}>Received/paid through</Text>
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

            <Text style={styles.label}>Date</Text>
            <DateField value={date} onChange={setDate} />
            <Text style={styles.label}>Time</Text>
            <TimeField hour={time.hour} minute={time.minute} onChange={(hour, minute) => setTime({ hour, minute })} compact />
          </ScrollView>
          <View style={styles.buttons}>
            <Pressable style={[styles.button, styles.cancel]} onPress={close} disabled={saving}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.button, styles.save]} onPress={save} disabled={saving}>
              {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>Save payment</Text>}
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
  heading: { fontSize: 20, fontWeight: '800', color: colors.text },
  balance: { fontSize: 14, color: colors.primary, fontWeight: '700', marginTop: 6 },
  form: { gap: 10, paddingVertical: 14 },
  label: { fontSize: 13, fontWeight: '700', color: colors.textMuted, marginTop: 4 },
  input: { fontSize: 16, color: colors.text, backgroundColor: colors.background, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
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
