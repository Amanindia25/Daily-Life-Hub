import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import DateField from '../../../components/DateField';
import TimeField from '../../../components/TimeField';
import MicButton from '../../../components/MicButton';
import { useVoiceInput } from '../../../hooks/useVoiceInput';
import { colors, radius, shadow } from '../../../theme';
import { fromKey, todayKey } from '../../../utils/date';
import type { TimeOfDay, TodoLanguage, TodoPriority } from '../todo.types';
import type { NewTodoInput } from '../hooks/useTodos';

export interface TodoInputProps {
  /** saves the new todo; rejects with an Error to show */
  onAdd: (data: NewTodoInput) => Promise<boolean>;
}

const initialClock = (): TimeOfDay => {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  return { hour: date.getHours(), minute: date.getMinutes() };
};

function FieldLabel({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export default function TodoInput({ onAdd }: TodoInputProps) {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(todayKey());
  const [dueTimeEnabled, setDueTimeEnabled] = useState(false);
  const [dueTime, setDueTime] = useState(initialClock);
  const [language, setLanguage] = useState<TodoLanguage>('en');
  const [priority, setPriority] = useState<TodoPriority>('medium');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState<TimeOfDay>({ hour: 9, minute: 0 });
  const [saving, setSaving] = useState(false);
  const titleVoice = useVoiceInput(setTitle, language === 'hi' ? 'hi-IN' : 'en-US');
  const descriptionVoice = useVoiceInput(setDescription, language === 'hi' ? 'hi-IN' : 'en-US');

  const toggleTitleVoice = () => {
    if (!titleVoice.listening) descriptionVoice.stop();
    titleVoice.toggle();
  };
  const toggleDescriptionVoice = () => {
    if (!descriptionVoice.listening) titleVoice.stop();
    descriptionVoice.toggle();
  };

  const reset = () => {
    setTitle('');
    setDescription('');
    setDueDate(todayKey());
    setDueTimeEnabled(false);
    setDueTime(initialClock());
    setLanguage('en');
    setPriority('medium');
    setReminderEnabled(false);
    setReminderTime({ hour: 9, minute: 0 });
  };

  const close = () => {
    titleVoice.stop();
    descriptionVoice.stop();
    setVisible(false);
  };

  const submit = async () => {
    if (!title.trim()) {
      Alert.alert('Todo heading required', 'Enter a heading before saving.');
      return;
    }
    const data: NewTodoInput = {
      title,
      description,
      dueDate,
      dueTime: dueTimeEnabled ? dueTime : null,
      language,
      priority,
      reminderEnabled,
      reminderHour: reminderTime.hour,
      reminderMinute: reminderTime.minute,
    };
    setSaving(true);
    titleVoice.stop();
    descriptionVoice.stop();
    try {
      await onAdd(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      reset();
      setVisible(false);
    } catch (error) {
      Alert.alert('Could not save todo', (error instanceof Error && error.message) || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => setVisible(true)}
        style={({ pressed }) => [styles.openButton, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel="Add a todo"
      >
        <Ionicons name="add" size={22} color={colors.white} />
        <Text style={styles.openButtonText}>Add Todo</Text>
      </Pressable>

      <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.backdrop} onPress={close} />
          <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom, maxHeight: '94%' }]}>
            <View style={styles.handle} />
            <View style={styles.headingRow}>
              <Text style={styles.heading}>New Todo</Text>
              <Pressable onPress={close} hitSlop={8} accessibilityLabel="Close">
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.form}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <FieldLabel>Todo date *</FieldLabel>
              <DateField value={dueDate} onChange={setDueDate} minimumDate={fromKey(todayKey())} />

              <View style={styles.optionRow}>
                <View style={styles.optionText}>
                  <Text style={styles.fieldTitle}>Add a time</Text>
                  <Text style={styles.hint}>Optional due time</Text>
                </View>
                <Switch value={dueTimeEnabled} onValueChange={setDueTimeEnabled} trackColor={{ true: colors.primaryLight }} />
              </View>
              {dueTimeEnabled && (
                <TimeField
                  hour={dueTime.hour}
                  minute={dueTime.minute}
                  onChange={(hour, minute) => setDueTime({ hour, minute })}
                  compact
                />
              )}

              <FieldLabel>Todo heading *</FieldLabel>
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  value={title}
                  onChangeText={setTitle}
                  placeholder={titleVoice.listening ? 'Listening…' : 'What do you need to do?'}
                  placeholderTextColor={colors.textMuted}
                  maxLength={120}
                  returnKeyType="next"
                />
                <MicButton listening={titleVoice.listening} onPress={toggleTitleVoice} />
              </View>

              <FieldLabel>Description (optional)</FieldLabel>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.descriptionInput]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder={descriptionVoice.listening ? 'Listening…' : 'Add details'}
                  placeholderTextColor={colors.textMuted}
                  multiline
                  maxLength={500}
                  textAlignVertical="top"
                />
                <MicButton listening={descriptionVoice.listening} onPress={toggleDescriptionVoice} />
              </View>

              <FieldLabel>Save language</FieldLabel>
              <View style={styles.segment}>
                {([
                  { key: 'en', label: 'English' },
                  { key: 'hi', label: 'हिन्दी' },
                ] as const).map((item) => {
                  const active = language === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setLanguage(item.key)}
                      style={[styles.segmentButton, active && styles.segmentButtonActive]}
                    >
                      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{item.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <FieldLabel>Priority</FieldLabel>
              <View style={styles.segment}>
                {(['low', 'medium', 'high'] as const).map((item) => {
                  const active = priority === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => setPriority(item)}
                      style={[styles.segmentButton, active && styles.segmentButtonActive]}
                    >
                      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                        {item[0].toUpperCase() + item.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                onPress={() => setReminderEnabled((enabled) => !enabled)}
                style={styles.reminderOption}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: reminderEnabled }}
              >
                <View style={[styles.checkbox, reminderEnabled && styles.checkboxChecked]}>
                  {reminderEnabled && <Ionicons name="checkmark" size={15} color={colors.white} />}
                </View>
                <View style={styles.optionText}>
                  <Text style={styles.fieldTitle}>Set a reminder</Text>
                  <Text style={styles.hint}>Ring on the todo date</Text>
                </View>
              </Pressable>
              {reminderEnabled && (
                <View style={styles.reminderRow}>
                  <Text style={styles.fieldTitle}>Reminder time</Text>
                  <TimeField
                    hour={reminderTime.hour}
                    minute={reminderTime.minute}
                    onChange={(hour, minute) => setReminderTime({ hour, minute })}
                    compact
                  />
                </View>
              )}
            </ScrollView>

            <View style={styles.buttons}>
              <Pressable style={[styles.button, styles.cancelButton]} onPress={close} disabled={saving}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.button, styles.saveButton, !title.trim() && styles.saveDisabled]}
                onPress={submit}
                disabled={saving || !title.trim()}
              >
                {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>Save Todo</Text>}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20,16,50,0.45)' },
  openButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'stretch',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 14,
    ...shadow,
  },
  openButtonText: { color: colors.white, fontWeight: '700', fontSize: 15 },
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
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  heading: { fontSize: 20, fontWeight: '800', color: colors.text },
  form: { gap: 10, paddingBottom: 14 },
  label: { fontSize: 13, fontWeight: '700', color: colors.textMuted, marginTop: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: {
    flex: 1,
    minHeight: 48,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  descriptionInput: { minHeight: 82, maxHeight: 130 },
  optionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  reminderOption: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionText: { flex: 1 },
  fieldTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  hint: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  segment: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: radius.md, padding: 4, gap: 4 },
  segmentButton: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: radius.sm },
  segmentButtonActive: { backgroundColor: colors.primary },
  segmentText: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
  segmentTextActive: { color: colors.white },
  reminderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  buttons: { flexDirection: 'row', gap: 12, paddingTop: 10 },
  button: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
  cancelButton: { backgroundColor: colors.background },
  cancelText: { color: colors.textMuted, fontWeight: '700', fontSize: 15 },
  saveButton: { backgroundColor: colors.primary },
  saveDisabled: { opacity: 0.5 },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
