import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow, type IoniconName } from '../../../theme';
import { formatDate, formatTime, todayKey } from '../../../utils/date';
import type { Todo } from '../todo.types';

export interface TodoItemProps {
  todo: Todo;
  /** true while this todo is being read aloud */
  speaking: boolean;
  onToggle: (id: string) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
  onSpeak: (todo: Todo) => void;
}

interface DateTone {
  color: string;
  bg: string;
  icon: IoniconName;
}

interface IconButtonProps {
  icon: IoniconName;
  color: string;
  bg: string;
  onPress: () => void;
  label: string;
}

function dateTone(todo: Todo): DateTone {
  if (todo.completed) return { color: colors.success, bg: colors.successSoft, icon: 'checkmark-circle' };
  const today = todayKey();
  if (todo.dueDate < today) return { color: colors.danger, bg: colors.dangerSoft, icon: 'alert-circle' };
  if (todo.dueDate === today) return { color: colors.warning, bg: colors.warningSoft, icon: 'sunny' };
  return { color: colors.primary, bg: colors.primarySoft, icon: 'calendar' };
}

function IconButton({ icon, color, bg, onPress, label }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconBtn, { backgroundColor: bg }, pressed && { transform: [{ scale: 0.92 }] }]}
    >
      <Ionicons name={icon} size={18} color={color} />
    </Pressable>
  );
}

function TodoItem({ todo, speaking, onToggle, onEdit, onDelete, onSpeak }: TodoItemProps) {
  const tone = dateTone(todo);
  const dueTime = todo.dueTime ? formatTime(todo.dueTime.hour, todo.dueTime.minute) : null;

  return (
    <View style={[styles.card, todo.completed && styles.cardDone]}>
      <View style={[styles.accent, { backgroundColor: tone.color }]} />

      <Pressable onPress={() => onToggle(todo.id)} hitSlop={10} accessibilityLabel="Toggle completed">
        <View style={[styles.check, todo.completed && styles.checkDone]}>
          {todo.completed && <Ionicons name="checkmark" size={16} color={colors.white} />}
        </View>
      </Pressable>

      <View style={styles.body}>
        <Text style={[styles.title, todo.completed && styles.titleDone]}>{todo.title}</Text>
        {!!todo.description && <Text style={styles.description} numberOfLines={2}>{todo.description}</Text>}
        <View style={styles.metadata}>
          <View style={[styles.dateBadge, { backgroundColor: tone.bg }]}>
            <Ionicons name={tone.icon} size={12} color={tone.color} />
            <Text style={[styles.dateText, { color: tone.color }]}>
              {formatDate(todo.dueDate)}
              {dueTime ? ` · ${dueTime.time} ${dueTime.period}` : ''}
            </Text>
          </View>
          {!!todo.priority && (
            <Text style={[styles.priority, todo.priority === 'high' && styles.highPriority]}>
              {todo.priority[0].toUpperCase() + todo.priority.slice(1)}
            </Text>
          )}
          {todo.reminderEnabled && <Ionicons name="notifications-outline" size={14} color={colors.primary} />}
        </View>
      </View>

      <View style={styles.actions}>
        <IconButton
          icon={speaking ? 'volume-high' : 'volume-medium-outline'}
          color={speaking ? colors.white : colors.primary}
          bg={speaking ? colors.primary : colors.primarySoft}
          onPress={() => onSpeak(todo)}
          label="Read todo aloud"
        />
        <IconButton icon="create-outline" color={colors.warning} bg={colors.warningSoft} onPress={() => onEdit(todo)} label="Edit todo" />
        <IconButton icon="trash-outline" color={colors.danger} bg={colors.dangerSoft} onPress={() => onDelete(todo)} label="Delete todo" />
      </View>
    </View>
  );
}

export default memo(TodoItem);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 10,
    overflow: 'hidden',
    ...shadow,
    shadowOpacity: 0.07,
    elevation: 2,
  },
  cardDone: { opacity: 0.75 },
  accent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: colors.success, borderColor: colors.success },
  body: { flex: 1, gap: 6 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text, lineHeight: 21 },
  titleDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  description: { fontSize: 12, lineHeight: 17, color: colors.textMuted },
  metadata: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  dateBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  dateText: { fontSize: 11, fontWeight: '700' },
  priority: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  highPriority: { color: colors.danger },
  actions: { flexDirection: 'row', gap: 6 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
