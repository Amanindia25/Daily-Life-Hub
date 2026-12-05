import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateField from '../../../components/DateField';
import { colors, radius, shadow, type IoniconName } from '../../../theme';
import { calculateAge, nextBirthday } from '../utils/age';
import { formatFullDate, todayKey, type DateKey } from '../../../utils/date';

const fmt = (n: number): string => n.toLocaleString('en-US');

interface StatCardProps {
  icon: IoniconName;
  label: string;
  value: string;
}

function StatCard({ icon, label, value }: StatCardProps) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export interface AgeCalculatorProps {
  /** save the current pair of dates to history */
  onSave?: (from: DateKey, to: DateKey) => void;
}

export default function AgeCalculator({ onSave }: AgeCalculatorProps) {
  const [fromDate, setFromDate] = useState<DateKey>('2000-01-01');
  const [toDate, setToDate] = useState<DateKey>(todayKey());

  const age = useMemo(() => calculateAge(fromDate, toDate), [fromDate, toDate]);
  const birthday = useMemo(() => nextBirthday(fromDate), [fromDate]);

  const swap = () => {
    setFromDate(toDate);
    setToDate(fromDate);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Date of birth / From</Text>
          <DateField value={fromDate} onChange={setFromDate} formatter={formatFullDate} style={styles.dateBtn} />
        </View>

        <View style={styles.swapRow}>
          <View style={styles.line} />
          <Pressable onPress={swap} style={styles.swapBtn} accessibilityLabel="Swap dates">
            <Ionicons name="swap-vertical" size={18} color={colors.primary} />
          </Pressable>
          <View style={styles.line} />
        </View>

        <View style={styles.field}>
          <View style={styles.fieldHead}>
            <Text style={styles.fieldLabel}>To date</Text>
            {toDate !== todayKey() && (
              <Pressable onPress={() => setToDate(todayKey())} hitSlop={6}>
                <Text style={styles.link}>Use today</Text>
              </Pressable>
            )}
          </View>
          <DateField value={toDate} onChange={setToDate} formatter={formatFullDate} style={styles.dateBtn} />
        </View>
      </View>

      <View style={styles.result}>
        <Text style={styles.resultLabel}>{age.swapped ? 'Difference (dates were reversed)' : 'Age'}</Text>
        <View style={styles.bigRow}>
          {[
            [age.years, 'Years'],
            [age.months, 'Months'],
            [age.days, 'Days'],
          ].map(([n, l]) => (
            <View key={l} style={styles.bigItem}>
              <Text style={styles.bigNumber}>{n}</Text>
              <Text style={styles.bigUnit}>{l}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.bornOn}>Starting day was a {age.bornOn}</Text>
        <Pressable
          onPress={() => onSave?.(fromDate, toDate)}
          style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="bookmark-outline" size={16} color={colors.primary} />
          <Text style={styles.saveText}>Save to history</Text>
        </Pressable>
      </View>

      <View style={styles.grid}>
        <StatCard icon="calendar-outline" label="Total months" value={fmt(age.totalMonths)} />
        <StatCard icon="albums-outline" label="Total weeks" value={fmt(age.totalWeeks)} />
        <StatCard icon="sunny-outline" label="Total days" value={fmt(age.totalDays)} />
        <StatCard icon="time-outline" label="Total hours" value={fmt(age.totalHours)} />
      </View>

      <View style={styles.birthday}>
        <View style={styles.cake}>
          <Ionicons name="gift" size={24} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.birthdayTitle}>
            {birthday.daysLeft === 0 ? '🎉 Happy birthday!' : `Next birthday in ${birthday.months}m ${birthday.days}d`}
          </Text>
          <Text style={styles.birthdaySub}>
            {birthday.daysLeft === 0
              ? `Turning ${birthday.turning} today`
              : `${fmt(birthday.daysLeft)} days left · on a ${birthday.weekday} · turning ${birthday.turning}`}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, ...shadow },
  field: { gap: 8 },
  fieldHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  link: { fontSize: 13, fontWeight: '700', color: colors.primary },
  dateBtn: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.md },
  swapRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 10 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  swapBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  result: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18, alignItems: 'center', ...shadow },
  resultLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  bigRow: { flexDirection: 'row', marginTop: 10, width: '100%' },
  bigItem: { flex: 1, alignItems: 'center' },
  bigNumber: { color: colors.white, fontSize: 40, fontWeight: '800' },
  bigUnit: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600' },
  bornOn: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 10 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, paddingHorizontal: 16, paddingVertical: 9, borderRadius: radius.pill, marginTop: 14 },
  saveText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexGrow: 1, flexBasis: '45%', backgroundColor: colors.card, borderRadius: radius.md, padding: 14, gap: 4, ...shadow, shadowOpacity: 0.06, elevation: 1 },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  birthday: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.warningSoft, borderRadius: radius.lg, padding: 14 },
  cake: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.warning, alignItems: 'center', justifyContent: 'center' },
  birthdayTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  birthdaySub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
