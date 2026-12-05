import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader, { MAX_CONTENT_WIDTH } from '../../components/ScreenHeader';
import KhataEntryModal from './components/KhataEntryModal';
import KhataSettlementModal from './components/KhataSettlementModal';
import { colors, radius, shadow } from '../../theme';
import { formatDate, formatTime, fromKey } from '../../utils/date';
import { formatMoney, getOutstanding } from '../../utils/finance';
import type { FinanceLedger } from '../../hooks/useFinanceLedger';
import type { KhataAccount, KhataEntry, KhataType } from './lenden.types';

type KhataFilter = 'all' | KhataType;

const FILTERS: { key: KhataFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'borrowed', label: 'I borrowed' },
  { key: 'lent', label: 'I lent' },
];

function accountName(account: KhataAccount): string {
  return account === 'online' ? 'Online · Bank' : 'Cash';
}

function isOverdue(entry: KhataEntry): boolean {
  if (!getOutstanding(entry)) return false;
  const deadline = fromKey(entry.dueDate);
  deadline.setHours(entry.dueTime?.hour ?? 23, entry.dueTime?.minute ?? 59, 0, 0);
  return deadline < new Date();
}

interface FilterBarProps {
  value: KhataFilter;
  onChange: (filter: KhataFilter) => void;
  counts: Record<KhataFilter, number>;
}

function FilterBar({ value, onChange, counts }: FilterBarProps) {
  return (
    <View style={styles.filters}>
      {FILTERS.map((filter) => {
        const active = value === filter.key;
        return (
          <Pressable
            key={filter.key}
            onPress={() => onChange(filter.key)}
            style={[styles.filterButton, active && styles.filterButtonActive]}
          >
            <Text style={[styles.filterText, active && styles.filterTextActive]}>{filter.label}</Text>
            <View style={[styles.filterCount, active && styles.filterCountActive]}>
              <Text style={[styles.filterCountText, active && styles.filterCountTextActive]}>{counts[filter.key]}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

interface KhataItemProps {
  entry: KhataEntry;
  onSettle: (entry: KhataEntry) => void;
  onDelete: (entry: KhataEntry) => void;
}

function KhataItem({ entry, onSettle, onDelete }: KhataItemProps) {
  const outstanding = getOutstanding(entry);
  const borrowed = entry.type === 'borrowed';
  const time = formatTime(entry.dueTime?.hour ?? 9, entry.dueTime?.minute ?? 0);
  const overdue = isOverdue(entry);

  return (
    <View style={styles.entryCard}>
      <View style={[styles.accent, { backgroundColor: borrowed ? colors.warning : colors.success }]} />
      <View style={styles.entryTop}>
        <View style={styles.entryIdentity}>
          <View style={[styles.personIcon, { backgroundColor: borrowed ? colors.warningSoft : colors.successSoft }]}>
            <Ionicons name={borrowed ? 'arrow-down' : 'arrow-up'} size={17} color={borrowed ? colors.warning : colors.success} />
          </View>
          <View style={styles.personText}>
            <Text style={styles.personName} numberOfLines={1}>{entry.name}</Text>
            <Text style={styles.personMeta} numberOfLines={1}>{entry.contact}</Text>
          </View>
        </View>
        <Pressable onPress={() => onDelete(entry)} hitSlop={8} accessibilityLabel="Delete Khata entry">
          <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
        </Pressable>
      </View>

      <View style={styles.amountRow}>
        <View>
          <Text style={styles.amountLabel}>{borrowed ? 'You owe' : 'They owe you'}</Text>
          <Text style={[styles.outstanding, outstanding === 0 && styles.settledText]}>
            {outstanding === 0 ? 'Settled' : formatMoney(outstanding)}
          </Text>
        </View>
        <View style={styles.originalAmount}>
          <Text style={styles.amountLabel}>Original</Text>
          <Text style={styles.originalValue}>{formatMoney(entry.amount)}</Text>
        </View>
      </View>

      <View style={styles.detailRow}>
        <Ionicons name="wallet-outline" size={14} color={colors.textMuted} />
        <Text style={styles.detailText}>{accountName(entry.account)}</Text>
        <Text style={styles.detailDot}>·</Text>
        <Text style={styles.detailText}>Added {formatDate(entry.date)}</Text>
      </View>
      <View style={styles.detailRow}>
        <Ionicons name="calendar-outline" size={14} color={overdue ? colors.danger : colors.primary} />
        <Text style={[styles.detailText, overdue && styles.overdueText]}>
          {borrowed ? 'Return by' : 'Expected by'} {formatDate(entry.dueDate)} · {time.time} {time.period}
        </Text>
        {overdue && <Text style={styles.overdueBadge}>Overdue</Text>}
      </View>

      {outstanding > 0 && (
        <Pressable onPress={() => onSettle(entry)} style={({ pressed }) => [styles.settleButton, pressed && { opacity: 0.8 }]}>
          <Ionicons name={borrowed ? 'checkmark-circle-outline' : 'cash-outline'} size={17} color={colors.white} />
          <Text style={styles.settleText}>{borrowed ? 'Record repayment' : 'Record received'}</Text>
        </Pressable>
      )}
    </View>
  );
}

interface EmptyKhataProps {
  filter: KhataFilter;
}

function EmptyKhata({ filter }: EmptyKhataProps) {
  const title = filter === 'borrowed' ? 'Nothing borrowed' : filter === 'lent' ? 'No money lent' : 'Khata diary is empty';
  const subtitle = filter === 'borrowed'
    ? 'Add money you have borrowed to track the return date.'
    : filter === 'lent'
      ? 'Add money you have lent to track when it is expected back.'
      : 'Track money borrowed from or lent to other people.';
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Ionicons name="book-outline" size={38} color={colors.primary} /></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{subtitle}</Text>
    </View>
  );
}

export interface KhataScreenProps {
  finance: FinanceLedger;
}

export default function KhataScreen({ finance }: KhataScreenProps) {
  const { width } = useWindowDimensions();
  const gutter = width >= 600 ? 24 : 16;
  const [filter, setFilter] = useState<KhataFilter>('all');
  const [adding, setAdding] = useState(false);
  const [settling, setSettling] = useState<KhataEntry | null>(null);

  const counts = useMemo((): Record<KhataFilter, number> => ({
    all: finance.entries.length,
    borrowed: finance.entries.filter((entry) => entry.type === 'borrowed').length,
    lent: finance.entries.filter((entry) => entry.type === 'lent').length,
  }), [finance.entries]);

  const visibleEntries = useMemo(
    () => finance.entries
      .filter((entry) => filter === 'all' || entry.type === filter)
      .sort((a, b) => {
        const aOutstanding = getOutstanding(a) > 0;
        const bOutstanding = getOutstanding(b) > 0;
        return Number(bOutstanding) - Number(aOutstanding) || a.dueDate.localeCompare(b.dueDate);
      }),
    [finance.entries, filter]
  );

  const handleDelete = (entry: KhataEntry) => {
    Alert.alert(
      'Delete Khata entry?',
      'This will remove the entry and its payment history.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => finance.deleteEntry(entry.id) },
      ]
    );
  };

  const listHeader = (
    <View style={styles.listHeader}>
      <FilterBar value={filter} onChange={setFilter} counts={counts} />
      <Text style={styles.sectionTitle}>{visibleEntries.length} {visibleEntries.length === 1 ? 'entry' : 'entries'}</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader overline="Borrowed and lent money" title="Len Den 📒">
        <View style={styles.headerNote}>
          <Ionicons name="book-outline" size={17} color={colors.white} />
          <Text style={styles.headerNoteText}>Khata is tracked separately from your Money balances.</Text>
        </View>
      </ScreenHeader>

      {finance.loading ? (
        <ActivityIndicator style={styles.loading} size="large" color={colors.primary} />
      ) : (
        <FlatList
          data={visibleEntries}
          keyExtractor={(entry) => entry.id}
          renderItem={({ item }) => <KhataItem entry={item} onSettle={setSettling} onDelete={handleDelete} />}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={<EmptyKhata filter={filter} />}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Pressable
        onPress={() => setAdding(true)}
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.94 }] }]}
        accessibilityRole="button"
        accessibilityLabel="Add Khata entry"
      >
        <Ionicons name="add" size={29} color={colors.white} />
        <Text style={styles.fabText}>Add Khata</Text>
      </Pressable>

      <KhataEntryModal visible={adding} onClose={() => setAdding(false)} onSave={finance.addEntry} />
      <KhataSettlementModal
        key={settling ? `${settling.id}-${getOutstanding(settling)}` : 'closed'}
        entry={settling}
        onClose={() => setSettling(null)}
        onSave={finance.recordSettlement}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 40 },
  list: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingTop: 16, paddingBottom: 110 },
  headerNote: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9 },
  headerNoteText: { flex: 1, color: 'rgba(255,255,255,0.92)', fontSize: 12, fontWeight: '600' },
  listHeader: { gap: 12, marginBottom: 12 },
  filters: { flexDirection: 'row', gap: 7 },
  filterButton: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, paddingVertical: 9, paddingHorizontal: 6, borderRadius: radius.pill },
  filterButtonActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  filterTextActive: { color: colors.white },
  filterCount: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, paddingHorizontal: 4 },
  filterCountActive: { backgroundColor: 'rgba(255,255,255,0.22)' },
  filterCountText: { color: colors.textMuted, fontSize: 10, fontWeight: '700' },
  filterCountTextActive: { color: colors.white },
  sectionTitle: { color: colors.textMuted, fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6 },
  entryCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: 14, paddingLeft: 17, overflow: 'hidden', ...shadow, shadowOpacity: 0.06, elevation: 2 },
  accent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  entryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  entryIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 },
  personIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  personText: { flex: 1, minWidth: 0, gap: 2 },
  personName: { color: colors.text, fontSize: 15, fontWeight: '800' },
  personMeta: { color: colors.textMuted, fontSize: 12 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12 },
  amountLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  outstanding: { color: colors.text, fontSize: 21, fontWeight: '800', marginTop: 2 },
  settledText: { color: colors.success, fontSize: 17 },
  originalAmount: { alignItems: 'flex-end' },
  originalValue: { color: colors.text, fontSize: 13, fontWeight: '700', marginTop: 3 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 9, flexWrap: 'wrap' },
  detailText: { color: colors.textMuted, fontSize: 11 },
  detailDot: { color: colors.textMuted, fontSize: 12 },
  overdueText: { color: colors.danger, fontWeight: '700' },
  overdueBadge: { backgroundColor: colors.dangerSoft, color: colors.danger, fontSize: 10, fontWeight: '800', paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.pill, overflow: 'hidden' },
  settleButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 10, marginTop: 12 },
  settleText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 38, paddingHorizontal: 24, gap: 8 },
  emptyIcon: { width: 78, height: 78, borderRadius: 39, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  emptyText: { color: colors.textMuted, textAlign: 'center', fontSize: 13, lineHeight: 19 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primary,
    ...shadow,
    shadowOpacity: 0.3,
    elevation: 8,
  },
  fabText: { color: colors.white, fontSize: 14, fontWeight: '700' },
});
