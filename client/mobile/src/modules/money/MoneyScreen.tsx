import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader, { MAX_CONTENT_WIDTH } from '../../components/ScreenHeader';
import MoneyEntryModal from './components/MoneyEntryModal';
import { colors, radius, shadow, type IoniconName } from '../../theme';
import { formatDate, formatTime } from '../../utils/date';
import { formatMoney, type FinanceFlow } from '../../utils/finance';
import type { FinanceLedger } from '../../hooks/useFinanceLedger';
import type { KhataAccount } from '../lenden/lenden.types';
import type { MoneyAccount, Transaction } from './money.types';

/** A Money Management transaction as shown in the activity list. */
type Activity = Transaction & { kind: 'money'; title: string };

interface Tone {
  color: string;
  bg: string;
}

function activityDateKey(activity: Pick<Transaction, 'date' | 'time'>): string {
  const hour = String(activity.time?.hour ?? 0).padStart(2, '0');
  const minute = String(activity.time?.minute ?? 0).padStart(2, '0');
  return `${activity.date}T${hour}:${minute}`;
}

function accountLabel(account: MoneyAccount | KhataAccount): string {
  if (account === 'online') return 'Online · Bank';
  return account === 'bank' ? 'Bank account' : 'Cash';
}

interface SummaryCardProps {
  label: string;
  value: number;
  icon: IoniconName;
  tone: Tone;
  style?: StyleProp<ViewStyle>;
}

function SummaryCard({ label, value, icon, tone, style }: SummaryCardProps) {
  return (
    <View style={[styles.summaryCard, style]}>
      <View style={[styles.summaryIcon, { backgroundColor: tone.bg }]}>
        <Ionicons name={icon} size={18} color={tone.color} />
      </View>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>{formatMoney(value)}</Text>
    </View>
  );
}

interface FlowCardProps {
  title: string;
  flow: FinanceFlow;
  icon: IoniconName;
  tone: Pick<Tone, 'color'>;
}

function FlowCard({ title, flow, icon, tone }: FlowCardProps) {
  return (
    <View style={styles.flowCard}>
      <View style={styles.flowHeading}>
        <Ionicons name={icon} size={17} color={tone.color} />
        <Text style={styles.flowTitle}>{title}</Text>
        <Text style={[styles.flowTotal, { color: tone.color }]}>{formatMoney(flow.total)}</Text>
      </View>
      <View style={styles.flowRow}>
        <Text style={styles.flowLabel}>Cash</Text>
        <Text style={styles.flowAmount}>{formatMoney(flow.cash)}</Text>
      </View>
      <View style={styles.flowRow}>
        <Text style={styles.flowLabel}>Bank</Text>
        <Text style={styles.flowAmount}>{formatMoney(flow.bank)}</Text>
      </View>
    </View>
  );
}

interface ActivityItemProps {
  activity: Activity;
  onDelete: (activity: Activity) => void;
}

function ActivityItem({ activity, onDelete }: ActivityItemProps) {
  const credit = activity.type === 'credit';
  const tone = credit
    ? { color: colors.success, bg: colors.successSoft }
    : { color: colors.warning, bg: colors.warningSoft };
  const time = formatTime(activity.time?.hour ?? 0, activity.time?.minute ?? 0);

  return (
    <View style={styles.activityCard}>
      <View style={[styles.activityIcon, { backgroundColor: tone.bg }]}>
        <Ionicons name={credit ? 'arrow-down' : 'arrow-up'} size={18} color={tone.color} />
      </View>
      <View style={styles.activityBody}>
        <Text style={styles.activityTitle} numberOfLines={1}>{activity.title}</Text>
        <Text style={styles.activityMeta} numberOfLines={1}>
          {accountLabel(activity.account)} · {formatDate(activity.date)} · {time.time} {time.period}
        </Text>
      </View>
      <View style={styles.activityAmount}>
        <Text style={[styles.activityValue, { color: tone.color }]} numberOfLines={1} adjustsFontSizeToFit>
          {credit ? '+' : '−'}{formatMoney(activity.amount)}
        </Text>
        {activity.kind === 'money' && (
          <Pressable onPress={() => onDelete(activity)} hitSlop={8} accessibilityLabel="Delete money entry">
            <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

function EmptyActivity() {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Ionicons name="wallet-outline" size={36} color={colors.primary} /></View>
      <Text style={styles.emptyTitle}>No money entries yet</Text>
      <Text style={styles.emptyText}>Add a credit or debit to start tracking your cash and bank balance.</Text>
    </View>
  );
}

export interface MoneyScreenProps {
  finance: FinanceLedger;
}

export default function MoneyScreen({ finance }: MoneyScreenProps) {
  const { width } = useWindowDimensions();
  const gutter = width >= 600 ? 24 : 16;
  const [adding, setAdding] = useState(false);

  const activities = useMemo(() => {
    return finance.transactions.map((transaction): Activity => ({
      ...transaction,
      kind: 'money',
      title: transaction.type === 'credit' ? transaction.source : transaction.purpose,
    })).sort((a, b) => activityDateKey(b).localeCompare(activityDateKey(a)));
  }, [finance.transactions]);

  const handleDelete = (activity: Activity) => {
    Alert.alert('Delete money entry?', 'This will update the cash and bank totals.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => finance.deleteTransaction(activity.id) },
    ]);
  };

  const listHeader = (
    <View style={styles.headerContent}>
      <View style={styles.totalCard}>
        <View style={styles.totalTop}>
          <View style={styles.totalIcon}><Ionicons name="wallet" size={19} color={colors.white} /></View>
          <Text style={styles.totalLabel}>Total savings</Text>
        </View>
        <Text style={styles.totalAmount} numberOfLines={1} adjustsFontSizeToFit>{formatMoney(finance.summary.cash + finance.summary.bank)}</Text>
        <Text style={styles.totalHint}>Cash + bank balance</Text>
      </View>

      <View style={styles.accountRow}>
        <SummaryCard
          label="Cash"
          value={finance.summary.cash}
          icon="cash-outline"
          tone={{ color: colors.primary, bg: colors.primarySoft }}
        />
        <SummaryCard
          label="Bank account"
          value={finance.summary.bank}
          icon="business-outline"
          tone={{ color: colors.success, bg: colors.successSoft }}
        />
      </View>

      <View style={styles.flowRowCards}>
        <FlowCard
          title="Total credited"
          flow={finance.summary.credited}
          icon="arrow-down-circle-outline"
          tone={{ color: colors.success }}
        />
        <FlowCard
          title="Total debited"
          flow={finance.summary.debited}
          icon="arrow-up-circle-outline"
          tone={{ color: colors.warning }}
        />
      </View>

      <Text style={styles.sectionTitle}>Recent activity</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader overline="Cash and bank, together" title="Money Management 💰" />
      {finance.loading ? (
        <ActivityIndicator style={styles.loading} size="large" color={colors.primary} />
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ActivityItem activity={item} onDelete={handleDelete} />}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={<EmptyActivity />}
          ItemSeparatorComponent={() => <View style={{ height: 9 }} />}
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Pressable
        onPress={() => setAdding(true)}
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.94 }] }]}
        accessibilityRole="button"
        accessibilityLabel="Add credit or debit"
      >
        <Ionicons name="add" size={29} color={colors.white} />
        <Text style={styles.fabText}>Add entry</Text>
      </Pressable>
      <MoneyEntryModal visible={adding} onClose={() => setAdding(false)} onSave={finance.addTransaction} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 40 },
  list: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingTop: 16, paddingBottom: 110 },
  headerContent: { gap: 12, marginBottom: 12 },
  totalCard: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18 },
  totalTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  totalIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  totalLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '700' },
  totalAmount: { color: colors.white, fontSize: 30, fontWeight: '800', marginTop: 10 },
  totalHint: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 2 },
  accountRow: { flexDirection: 'row', gap: 10 },
  summaryCard: { flex: 1, minWidth: 0, backgroundColor: colors.card, borderRadius: radius.md, padding: 12, ...shadow, shadowOpacity: 0.06, elevation: 2 },
  summaryIcon: { width: 31, height: 31, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  summaryLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  summaryValue: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 3 },
  flowRowCards: { flexDirection: 'row', gap: 10 },
  flowCard: { flex: 1, minWidth: 0, backgroundColor: colors.card, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.border },
  flowHeading: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8, flexWrap: 'wrap' },
  flowTitle: { flex: 1, minWidth: 60, color: colors.text, fontSize: 12, fontWeight: '700' },
  flowTotal: { fontSize: 12, fontWeight: '800' },
  flowRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, gap: 4 },
  flowLabel: { color: colors.textMuted, fontSize: 11 },
  flowAmount: { color: colors.text, fontSize: 11, fontWeight: '700' },
  sectionTitle: { color: colors.textMuted, fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 4 },
  activityCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: radius.md, padding: 12, ...shadow, shadowOpacity: 0.05, elevation: 1 },
  activityIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  activityBody: { flex: 1, minWidth: 0, gap: 4 },
  activityTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  activityMeta: { color: colors.textMuted, fontSize: 11 },
  activityAmount: { alignItems: 'flex-end', gap: 6, maxWidth: 104 },
  activityValue: { fontSize: 13, fontWeight: '800' },
  empty: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24, gap: 8 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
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
