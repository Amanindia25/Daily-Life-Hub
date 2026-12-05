import { memo } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow } from '../../../theme';
import { formatTime, nextRing, timeUntil } from '../services/alarms';
import { getRingtone } from '../services/ringtones';
import { formatDate } from '../../../utils/date';
import type { IoniconName } from '../../../theme';
import type { Alarm } from '../alarm.types';

export interface AlarmItemProps {
  alarm: Alarm;
  onToggle: (id: string) => void;
  onEdit: (alarm: Alarm) => void;
  onDelete: (alarm: Alarm) => void;
}

function scheduleLabel(alarm: Alarm): { icon: IoniconName; text: string } {
  if (alarm.type === 'daily') return { icon: 'repeat', text: 'Every day' };
  if (alarm.type === 'date') return { icon: 'calendar', text: formatDate(alarm.date) };
  return { icon: 'time', text: 'Once' };
}

function AlarmItem({ alarm, onToggle, onEdit, onDelete }: AlarmItemProps) {
  const { time, period } = formatTime(alarm.hour, alarm.minute);
  const schedule = scheduleLabel(alarm);
  const next = nextRing(alarm);
  const expired = !alarm.enabled && alarm.type !== 'daily' && !!alarm.fireAt && new Date(alarm.fireAt) <= new Date();

  return (
    <Pressable onPress={() => onEdit(alarm)} style={({ pressed }) => [styles.card, !alarm.enabled && styles.off, pressed && { opacity: 0.9 }]}>
      <View style={styles.top}>
        <View style={styles.timeRow}>
          <Text style={[styles.time, !alarm.enabled && styles.mutedText]}>{time}</Text>
          <Text style={[styles.period, !alarm.enabled && styles.mutedText]}>{period}</Text>
        </View>
        <Switch
          value={alarm.enabled}
          onValueChange={() => onToggle(alarm.id)}
          trackColor={{ false: colors.border, true: colors.primaryLight }}
          thumbColor={alarm.enabled ? colors.primary : '#f4f3f4'}
        />
      </View>

      {!!alarm.label && <Text style={styles.label} numberOfLines={1}>{alarm.label}</Text>}

      <View style={styles.bottom}>
        <View style={styles.tags}>
          <View style={styles.tag}>
            <Ionicons name={schedule.icon} size={12} color={colors.primary} />
            <Text style={styles.tagText}>{schedule.text}</Text>
          </View>
          <View style={[styles.tag, styles.tagSoft]}>
            <Ionicons name="musical-notes" size={12} color={colors.textMuted} />
            <Text style={[styles.tagText, { color: colors.textMuted }]}>{getRingtone(alarm.ringtone).label}</Text>
          </View>
        </View>
        <Pressable onPress={() => onDelete(alarm)} hitSlop={8} style={styles.delete} accessibilityLabel="Delete alarm">
          <Ionicons name="trash-outline" size={17} color={colors.danger} />
        </Pressable>
      </View>

      <Text style={[styles.status, expired && { color: colors.danger }]}>
        {next ? `Rings in ${timeUntil(next)}` : expired ? 'Already rang · switch on to set again' : 'Off'}
      </Text>
    </Pressable>
  );
}

export default memo(AlarmItem);

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 6, ...shadow, shadowOpacity: 0.07, elevation: 2 },
  off: { backgroundColor: '#FAFAFD' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  time: { fontSize: 38, fontWeight: '800', color: colors.text, letterSpacing: 1 },
  period: { fontSize: 15, fontWeight: '700', color: colors.primary, marginBottom: 8 },
  mutedText: { color: colors.textMuted },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primarySoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill },
  tagSoft: { backgroundColor: colors.background },
  tagText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  delete: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.dangerSoft, alignItems: 'center', justifyContent: 'center' },
  status: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
});
