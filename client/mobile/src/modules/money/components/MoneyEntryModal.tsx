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
import type { TransactionInput } from '../../../hooks/useFinanceLedger';
import type { MoneyAccount, TimeOfDay, TransactionType } from '../money.types';

function currentTime(): TimeOfDay {
  const now = new Date();
  return { hour: now.getHours(), minute: now.getMinutes() };
}

export interface MoneyEntryModalProps {
  visible: boolean;
  onClose: () => void;
  /** may throw (or reject) with a readable message; the modal shows it */
  onSave: (data: TransactionInput) => void | Promise<void>;
}

export default function MoneyEntryModal({ visible, onClose, onSave }: MoneyEntryModalProps) {
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<TransactionType>('credit');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState<MoneyAccount>('cash');
  const [date, setDate] = useState<DateKey>(todayKey());
  const [time, setTime] = useState<TimeOfDay>(currentTime);
  const [source, setSource] = useState('');
  const [purpose, setPurpose] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setType('credit');
    setAmount('');
    setAccount('cash');
    setDate(todayKey());
    setTime(currentTime());
    setSource('');
    setPurpose('');
  };

  const close = () => {
    if (saving) return;
    onClose();
  };

  const save = async () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      Alert.alert('Amount required', 'Enter an amount greater than zero.');
      return;
    }
    const detail = type === 'credit' ? source.trim() : purpose.trim();
    if (!detail) {
      Alert.alert(type === 'credit' ? 'Income source required' : 'Purpose required', 'Please fill in this field.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        type,
        amount: value,
        account,
        date,
        time,
        source: type === 'credit' ? detail : '',
        purpose: type === 'debit' ? detail : '',
      });
      reset();
      onClose();
    } catch (error) {
      Alert.alert('Could not save entry', (error instanceof Error && error.message) || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom, maxHeight: '94%' }]}>
          <View style={styles.handle} />
          <Text style={styles.heading}>Add money entry</Text>
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Entry type</Text>
            <View style={styles.segment}>
              {([
                { key: 'credit', label: 'Credit · Money in' },
                { key: 'debit', label: 'Debit · Money out' },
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

            <Text style={styles.label}>{type === 'credit' ? 'Received into' : 'Spent from'}</Text>
            <View style={styles.segment}>
              {([
                { key: 'cash', label: 'Cash' },
                { key: 'bank', label: 'Bank account' },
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

            <Text style={styles.label}>{type === 'credit' ? 'Date received' : 'Date spent'}</Text>
            <DateField value={date} onChange={setDate} />
            <Text style={styles.label}>Time</Text>
            <TimeField hour={time.hour} minute={time.minute} onChange={(hour, minute) => setTime({ hour, minute })} compact />

            <Text style={styles.label}>{type === 'credit' ? 'Source of income *' : 'Purpose *'}</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              value={type === 'credit' ? source : purpose}
              onChangeText={type === 'credit' ? setSource : setPurpose}
              placeholder={type === 'credit' ? 'e.g. Salary, freelance work' : 'What was this money spent on?'}
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={160}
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
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  segment: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: radius.md, padding: 4, gap: 4 },
  segmentButton: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, paddingVertical: 10, borderRadius: radius.sm },
  segmentButtonActive: { backgroundColor: colors.primary },
  segmentText: { color: colors.textMuted, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  segmentTextActive: { color: colors.white },
  buttons: { flexDirection: 'row', gap: 12, paddingTop: 10 },
  button: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
  cancel: { backgroundColor: colors.background },
  cancelText: { color: colors.textMuted, fontWeight: '700', fontSize: 15 },
  save: { backgroundColor: colors.primary },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
