import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateField from '../../../components/DateField';
import { colors, radius, type IoniconName } from '../../../theme';
import type { DateKey } from '../../../utils/date';

export type TodoFilter = 'all' | 'pending' | 'completed' | 'today' | 'past';

export interface FilterOption {
  key: TodoFilter;
  label: string;
  icon: IoniconName;
}

export interface FilterBarProps {
  filter: TodoFilter;
  onFilterChange: (filter: TodoFilter) => void;
  /** number of todos per filter */
  counts: Partial<Record<TodoFilter, number>>;
  selectedDate: DateKey | null;
  onDateChange: (date: DateKey | null) => void;
}

export const FILTERS: FilterOption[] = [
  { key: 'all', label: 'All', icon: 'apps-outline' },
  { key: 'pending', label: 'Pending', icon: 'time-outline' },
  { key: 'completed', label: 'Completed', icon: 'checkmark-done-outline' },
  { key: 'today', label: 'Today', icon: 'today-outline' },
  { key: 'past', label: 'Past', icon: 'hourglass-outline' },
];

export default function FilterBar({ filter, onFilterChange, counts, selectedDate, onDateChange }: FilterBarProps) {
  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => onFilterChange(f.key)}
              style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name={f.icon} size={15} color={active ? colors.white : colors.textMuted} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
              <View style={[styles.badge, active && styles.badgeActive]}>
                <Text style={[styles.badgeText, active && styles.badgeTextActive]}>{counts[f.key] ?? 0}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.dateRow}>
        <Text style={styles.dateLabel}>Filter by date</Text>
        <View style={styles.dateControls}>
          <DateField value={selectedDate} onChange={onDateChange} placeholder="Any date" />
          {selectedDate && (
            <Pressable onPress={() => onDateChange(null)} hitSlop={8} style={styles.clear}>
              <Ionicons name="close" size={16} color={colors.danger} />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  chips: { gap: 8, paddingVertical: 2, paddingRight: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  chipTextActive: { color: colors.white },
  badge: { minWidth: 22, paddingHorizontal: 6, height: 22, borderRadius: 11, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  badgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.textMuted },
  badgeTextActive: { color: colors.white },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateLabel: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  dateControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  clear: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.dangerSoft, alignItems: 'center', justifyContent: 'center' },
});
