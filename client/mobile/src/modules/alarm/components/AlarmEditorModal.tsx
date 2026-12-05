import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateField from '../../../components/DateField';
import TimeField from '../../../components/TimeField';
import { useRingtonePlayer } from '../hooks/useRingtonePlayer';
import { ALARM_TYPES } from '../services/alarms';
import { DEFAULT_RINGTONE, RINGTONES } from '../services/ringtones';
import { colors, radius } from '../../../theme';
import { fromKey, todayKey, type DateKey } from '../../../utils/date';
import type { Alarm } from '../alarm.types';
import type { AlarmInput } from '../hooks/useAlarms';

/** What the editor is open for: a new alarm, an existing one, or nothing (closed). */
export type AlarmEditorTarget = Alarm | 'new' | null;

export interface AlarmEditorModalProps {
  alarm: AlarmEditorTarget;
  onClose: () => void;
  /** id is null for a new alarm; resolves to true when the alarm was saved */
  onSave: (id: string | null, data: AlarmInput) => Promise<boolean>;
  onDelete: (alarm: Alarm) => void;
}

/** The form state; `date` is always set so the date picker has a value. */
type Draft = Omit<AlarmInput, 'date'> & { date: DateKey };

function defaultDraft(): Draft {
  const d = new Date(Date.now() + 60 * 60000); // one hour from now
  return { label: '', type: 'daily', hour: d.getHours(), minute: 0, date: todayKey(), ringtone: DEFAULT_RINGTONE };
}

/** Bottom sheet for creating (alarm === 'new') or editing an alarm. */
export default function AlarmEditorModal({ alarm, onClose, onSave, onDelete }: AlarmEditorModalProps) {
  const insets = useSafeAreaInsets();
  const preview = useRingtonePlayer();
  const [draft, setDraft] = useState<Draft>(defaultDraft());
  const [saving, setSaving] = useState(false);
  const isNew = alarm === 'new';

  // Reset the form whenever the editor opens for another alarm (adjusting state
  // during render instead of in an effect).
  const [syncedAlarm, setSyncedAlarm] = useState<AlarmEditorTarget>(null);
  if (alarm !== syncedAlarm) {
    setSyncedAlarm(alarm);
    if (alarm) setDraft(alarm === 'new' ? defaultDraft() : { ...alarm, date: alarm.date || todayKey() });
  }

  const set = (changes: Partial<Draft>) => setDraft((d) => ({ ...d, ...changes }));

  const close = () => {
    preview.stop();
    onClose();
  };

  const save = async () => {
    preview.stop();
    setSaving(true);
    const data: AlarmInput = {
      label: draft.label.trim(),
      type: draft.type,
      hour: draft.hour,
      minute: draft.minute,
      date: draft.type === 'date' ? draft.date : null,
      ringtone: draft.ringtone,
    };
    const ok = await onSave(alarm && alarm !== 'new' ? alarm.id : null, data);
    setSaving(false);
    if (ok) onClose();
  };

  const typeInfo = ALARM_TYPES.find((t) => t.key === draft.type);

  return (
    <Modal visible={!!alarm} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.flex}>
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom, maxHeight: '92%' }]}>
          <View style={styles.handle} />
          <View style={styles.headRow}>
            <Text style={styles.heading}>{isNew ? 'New Alarm' : 'Edit Alarm'}</Text>
            {!isNew && (
              <Pressable onPress={() => { preview.stop(); if (alarm) onDelete(alarm); }} hitSlop={8} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
                <Text style={styles.deleteText}>Delete</Text>
              </Pressable>
            )}
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <TimeField hour={draft.hour} minute={draft.minute} onChange={(hour, minute) => set({ hour, minute })} />

            <Text style={styles.section}>Repeat</Text>
            <View style={styles.segment}>
              {ALARM_TYPES.map((t) => {
                const active = t.key === draft.type;
                return (
                  <Pressable key={t.key} onPress={() => set({ type: t.key })} style={[styles.segmentBtn, active && styles.segmentActive]}>
                    <Ionicons name={t.icon} size={16} color={active ? colors.white : colors.textMuted} />
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{t.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.hint}>{typeInfo?.hint}</Text>

            {draft.type === 'date' && (
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Date</Text>
                <DateField value={draft.date} onChange={(date) => set({ date })} minimumDate={fromKey(todayKey())} />
              </View>
            )}

            <Text style={styles.section}>Label</Text>
            <TextInput
              style={styles.input}
              value={draft.label}
              onChangeText={(label) => set({ label })}
              placeholder="e.g. Wake up, Gym, Medicine"
              placeholderTextColor={colors.textMuted}
              maxLength={40}
            />

            <Text style={styles.section}>Ringtone</Text>
            <View style={styles.ringtones}>
              {RINGTONES.map((r) => {
                const selected = r.key === draft.ringtone;
                const playing = preview.playingKey === r.key;
                return (
                  <Pressable key={r.key} onPress={() => set({ ringtone: r.key })} style={[styles.ringtone, selected && styles.ringtoneSelected]}>
                    <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={20} color={selected ? colors.primary : colors.textMuted} />
                    <Ionicons name={r.icon} size={18} color={colors.text} />
                    <Text style={[styles.ringtoneLabel, selected && { color: colors.primary }]}>{r.label}</Text>
                    <Pressable
                      onPress={() => (playing ? preview.stop() : preview.play(r.key))}
                      hitSlop={8}
                      style={[styles.playBtn, playing && styles.playBtnActive]}
                      accessibilityLabel={`Preview ${r.label}`}
                    >
                      <Ionicons name={playing ? 'stop' : 'play'} size={14} color={playing ? colors.white : colors.primary} />
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.buttons}>
            <Pressable style={[styles.btn, styles.cancel]} onPress={close}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.save]} onPress={save} disabled={saving}>
              {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>{isNew ? 'Set Alarm' : 'Update Alarm'}</Text>}
            </Pressable>
          </View>
        </View>
      </View>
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
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  heading: { fontSize: 20, fontWeight: '800', color: colors.text },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.dangerSoft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  deleteText: { color: colors.danger, fontWeight: '700', fontSize: 13 },
  content: { gap: 10, paddingBottom: 16 },
  section: { fontSize: 13, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 8 },
  segment: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: radius.md, padding: 4, gap: 4 },
  segmentBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, borderRadius: radius.sm },
  segmentActive: { backgroundColor: colors.primary },
  segmentText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  segmentTextActive: { color: colors.white },
  hint: { fontSize: 12, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  input: { fontSize: 16, color: colors.text, backgroundColor: colors.background, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  ringtones: { gap: 8 },
  ringtone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ringtoneSelected: { borderColor: colors.primaryLight, backgroundColor: colors.primarySoft },
  ringtoneLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  playBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  playBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  buttons: { flexDirection: 'row', gap: 12, paddingTop: 8 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center' },
  cancel: { backgroundColor: colors.background },
  cancelText: { color: colors.textMuted, fontWeight: '700', fontSize: 15 },
  save: { backgroundColor: colors.primary },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
