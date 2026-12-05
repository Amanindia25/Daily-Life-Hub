import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow } from '../../../theme';
import { formatFullDate } from '../../../utils/date';
import type { Calculation } from '../calculator.types';

function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

interface EntryProps {
  item: Calculation;
  onEdit: (item: Calculation) => void;
  onDelete: (item: Calculation) => void;
}

function Entry({ item, onEdit, onDelete }: EntryProps) {
  const isBasic = item.type === 'basic';
  return (
    <View style={styles.item}>
      <View style={[styles.badge, { backgroundColor: isBasic ? colors.primarySoft : colors.warningSoft }]}>
        <Ionicons name={isBasic ? 'calculator' : 'gift'} size={16} color={isBasic ? colors.primary : colors.warning} />
      </View>
      <View style={styles.body}>
        {!!item.note && <Text style={styles.note} numberOfLines={1}>{item.note}</Text>}
        {isBasic ? (
          <Text style={styles.main} numberOfLines={2}>
            {item.expression} <Text style={styles.result}>= {item.result}</Text>
          </Text>
        ) : (
          <>
            <Text style={styles.main}>
              <Text style={styles.result}>
                {item.result.years}y {item.result.months}m {item.result.days}d
              </Text>
            </Text>
            <Text style={styles.sub} numberOfLines={1}>
              {formatFullDate(item.from)} → {formatFullDate(item.to)}
            </Text>
          </>
        )}
        <Text style={styles.time}>
          {timeAgo(item.updatedAt)}
          {item.updatedAt !== item.createdAt ? ' · edited' : ''}
        </Text>
      </View>
      <Pressable onPress={() => onEdit(item)} hitSlop={6} style={[styles.icon, { backgroundColor: colors.warningSoft }]} accessibilityLabel="Edit calculation">
        <Ionicons name="create-outline" size={16} color={colors.warning} />
      </Pressable>
      <Pressable onPress={() => onDelete(item)} hitSlop={6} style={[styles.icon, { backgroundColor: colors.dangerSoft }]} accessibilityLabel="Delete calculation">
        <Ionicons name="trash-outline" size={16} color={colors.danger} />
      </Pressable>
    </View>
  );
}

/** Saved calculations (stored in calculator.json) with edit / delete / clear all. */
export interface CalculationHistoryProps {
  items: Calculation[];
  onEdit: (item: Calculation) => void;
  /** receives the calculation's id (after the user confirms) */
  onDelete: (id: string) => void;
  /** called after the user confirms clearing every listed item */
  onClear: () => void;
}

export default function CalculationHistory({ items, onEdit, onDelete, onClear }: CalculationHistoryProps) {
  const confirmDelete = (item: Calculation) =>
    Alert.alert('Delete calculation?', 'This entry will be removed from your history.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(item.id) },
    ]);

  const confirmClear = () =>
    Alert.alert('Clear history?', `All ${items.length} saved calculations here will be deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear all', style: 'destructive', onPress: onClear },
    ]);

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.title}>History ({items.length})</Text>
        {items.length > 0 && (
          <Pressable onPress={confirmClear} hitSlop={6}>
            <Text style={styles.clear}>Clear all</Text>
          </Pressable>
        )}
      </View>
      {items.length === 0 ? (
        <Text style={styles.empty}>No saved calculations yet.</Text>
      ) : (
        items.map((item) => <Entry key={item.id} item={item} onEdit={onEdit} onDelete={confirmDelete} />)
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 10, marginTop: 8 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 13, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  clear: { fontSize: 13, fontWeight: '700', color: colors.danger },
  empty: { fontSize: 14, color: colors.textMuted, textAlign: 'center', paddingVertical: 16 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 12,
    ...shadow,
    shadowOpacity: 0.06,
    elevation: 1,
  },
  badge: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 },
  note: { fontSize: 12, fontWeight: '700', color: colors.primary },
  main: { fontSize: 15, fontWeight: '600', color: colors.text },
  result: { fontWeight: '800', color: colors.primary },
  sub: { fontSize: 12, color: colors.textMuted },
  time: { fontSize: 11, color: colors.textMuted },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
