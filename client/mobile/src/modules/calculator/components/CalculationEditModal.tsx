import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateField from '../../../components/DateField';
import { computeResult, normalizeExpression, type CalculationChanges } from '../hooks/useCalculations';
import { colors, radius } from '../../../theme';
import { formatFullDate } from '../../../utils/date';
import type { Calculation } from '../calculator.types';

export interface CalculationEditModalProps {
  /** the calculation being edited; the modal is hidden while null */
  item: Calculation | null;
  onClose: () => void;
  onSave: (id: string, changes: CalculationChanges) => void;
}

/** Edit a saved calculation: the expression (basic) or the two dates (age), plus a note. */
export default function CalculationEditModal({ item, onClose, onSave }: CalculationEditModalProps) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Calculation | null>(null);

  // Copy the item into the draft whenever the editor opens for another item
  // (adjusting state during render instead of in an effect).
  const [syncedItem, setSyncedItem] = useState<Calculation | null>(null);
  if (item !== syncedItem) {
    setSyncedItem(item);
    if (item) setDraft({ ...item });
  }

  const preview = useMemo((): { ok: boolean; text: string } => {
    if (!draft) return { ok: false, text: '' };
    try {
      const result = computeResult(draft);
      return {
        // A string result is a basic calculation (same test as draft.type === 'basic').
        ok: true,
        text: typeof result === 'string' ? `= ${result}` : `${result.years}y ${result.months}m ${result.days}d`,
      };
    } catch (e) {
      return { ok: false, text: e instanceof Error ? e.message : '' };
    }
  }, [draft]);

  if (!draft) return null;
  // Only called while a draft is open, so d is never null here.
  const set = (changes: CalculationChanges) => setDraft((d) => d && { ...d, ...changes });

  const save = () => {
    if (!preview.ok) return;
    const changes: CalculationChanges =
      draft.type === 'basic'
        ? { expression: draft.expression, note: (draft.note || '').trim() }
        : { from: draft.from, to: draft.to, note: (draft.note || '').trim() };
    onSave(draft.id, changes);
    onClose();
  };

  return (
    <Modal visible={!!item} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
          <View style={styles.handle} />
          <Text style={styles.heading}>Edit {draft.type === 'basic' ? 'Calculation' : 'Age Calculation'}</Text>

          {draft.type === 'basic' ? (
            <View style={styles.field}>
              <Text style={styles.label}>Expression</Text>
              <TextInput
                style={[styles.input, styles.exprInput]}
                value={draft.expression}
                onChangeText={(t) => set({ expression: normalizeExpression(t) })}
                placeholder="e.g. 12×4+3"
                placeholderTextColor={colors.textMuted}
                keyboardType={Platform.OS === 'android' ? 'visible-password' : 'numbers-and-punctuation'}
                autoCorrect={false}
                autoFocus
              />
              <Text style={styles.help}>Use + − × ÷ % (you can also type * and /)</Text>
            </View>
          ) : (
            <>
              <View style={styles.row}>
                <Text style={styles.label}>From</Text>
                <DateField value={draft.from} onChange={(from) => set({ from })} formatter={formatFullDate} />
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>To</Text>
                <DateField value={draft.to} onChange={(to) => set({ to })} formatter={formatFullDate} />
              </View>
            </>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Note (optional)</Text>
            <TextInput
              style={styles.input}
              value={draft.note || ''}
              onChangeText={(note) => set({ note })}
              placeholder={draft.type === 'basic' ? 'e.g. Grocery bill' : "e.g. Mom's age"}
              placeholderTextColor={colors.textMuted}
              maxLength={40}
            />
          </View>

          <View style={[styles.preview, !preview.ok && { backgroundColor: colors.dangerSoft }]}>
            <Text style={[styles.previewText, !preview.ok && { color: colors.danger }]}>{preview.text || ' '}</Text>
          </View>

          <View style={styles.buttons}>
            <Pressable style={[styles.btn, styles.cancel]} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.save, !preview.ok && { opacity: 0.5 }]} onPress={save} disabled={!preview.ok}>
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
    gap: 14,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center' },
  heading: { fontSize: 20, fontWeight: '800', color: colors.text },
  field: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  input: { fontSize: 16, color: colors.text, backgroundColor: colors.background, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  exprInput: { fontSize: 22, fontWeight: '700' },
  help: { fontSize: 12, color: colors.textMuted },
  preview: { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 12, alignItems: 'flex-end' },
  previewText: { fontSize: 20, fontWeight: '800', color: colors.primary },
  buttons: { flexDirection: 'row', gap: 12 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
  cancel: { backgroundColor: colors.background },
  cancelText: { color: colors.textMuted, fontWeight: '700', fontSize: 15 },
  save: { backgroundColor: colors.primary },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
