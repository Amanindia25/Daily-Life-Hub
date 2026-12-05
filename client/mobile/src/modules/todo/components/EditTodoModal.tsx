import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateField from '../../../components/DateField';
import MicButton from '../../../components/MicButton';
import { useVoiceInput } from '../../../hooks/useVoiceInput';
import { colors, radius } from '../../../theme';
import type { DateKey } from '../../../utils/date';
import type { Todo } from '../todo.types';
import type { TodoChanges } from '../hooks/useTodos';

export interface EditTodoModalProps {
  /** the todo being edited; null hides the modal */
  todo: Todo | null;
  onClose: () => void;
  onSave: (id: string, changes: TodoChanges) => Promise<void>;
}

export default function EditTodoModal({ todo, onClose, onSave }: EditTodoModalProps) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(() => todo?.title || '');
  const [dueDate, setDueDate] = useState<DateKey | null>(() => todo?.dueDate || null);
  const [saving, setSaving] = useState(false);
  const voice = useVoiceInput(setText, todo?.language === 'hi' ? 'hi-IN' : 'en-US');

  const close = () => {
    voice.stop();
    onClose();
  };

  const save = async () => {
    if (!text.trim()) return;
    // Both are always set while the modal is open (it only shows with a todo).
    if (!todo || !dueDate) return;
    voice.stop();
    setSaving(true);
    try {
      await onSave(todo.id, { title: text.trim(), dueDate });
      onClose();
    } catch (error) {
      Alert.alert('Could not update todo', (error instanceof Error && error.message) || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={!!todo} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
          <View style={styles.handle} />
          <Text style={styles.heading}>Edit Todo</Text>

          <View style={styles.row}>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Todo title"
              placeholderTextColor={colors.textMuted}
              multiline
              autoFocus
            />
            <MicButton listening={voice.listening} onPress={voice.toggle} />
          </View>

          <View style={styles.dateRow}>
            <Text style={styles.label}>Due date</Text>
            <DateField value={dueDate} onChange={setDueDate} />
          </View>

          <View style={styles.buttons}>
            <Pressable style={[styles.btn, styles.cancel]} onPress={close}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.save, !text.trim() && { opacity: 0.5 }]} onPress={save} disabled={!text.trim() || saving}>
              <Text style={styles.saveText}>Save Changes</Text>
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
    gap: 16,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center' },
  heading: { fontSize: 20, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: {
    flex: 1,
    minHeight: 52,
    maxHeight: 140,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  buttons: { flexDirection: 'row', gap: 12 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
  cancel: { backgroundColor: colors.background },
  cancelText: { color: colors.textMuted, fontWeight: '700', fontSize: 15 },
  save: { backgroundColor: colors.primary },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
