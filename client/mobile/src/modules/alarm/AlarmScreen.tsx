import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenHeader, { MAX_CONTENT_WIDTH } from '../../components/ScreenHeader';
import AlarmItem from './components/AlarmItem';
import AlarmEditorModal, { type AlarmEditorTarget } from './components/AlarmEditorModal';
import { useAlarms, type AlarmInput } from './hooks/useAlarms';
import { formatTime, nextRing, timeUntil } from './services/alarms';
import { colors, radius, shadow } from '../../theme';
import type { Alarm } from './alarm.types';

export default function AlarmScreen() {
  const { width } = useWindowDimensions();
  const gutter = width >= 600 ? 24 : 16;
  const { alarms, loading, addAlarm, updateAlarm, toggleAlarm, deleteAlarm } = useAlarms();
  const [editing, setEditing] = useState<AlarmEditorTarget>(null); // null | 'new' | alarm

  const sorted = useMemo(
    () => [...alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)),
    [alarms]
  );

  const upcoming = useMemo(() => {
    const next = alarms
      .map((a) => ({ alarm: a, at: nextRing(a) }))
      .filter((x): x is { alarm: Alarm; at: Date } => !!x.at)
      .sort((a, b) => a.at.getTime() - b.at.getTime())[0];
    return next ?? null;
  }, [alarms]);

  const activeCount = alarms.filter((a) => a.enabled).length;

  const handleSave = useCallback(
    (id: string | null, data: AlarmInput) => (id ? updateAlarm(id, data) : addAlarm(data)),
    [addAlarm, updateAlarm]
  );

  const handleDelete = useCallback(
    (alarm: Alarm) => {
      const { time, period } = formatTime(alarm.hour, alarm.minute);
      Alert.alert('Delete alarm?', `${alarm.label || 'Alarm'} at ${time} ${period} will be removed.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteAlarm(alarm.id);
            setEditing(null);
          },
        },
      ]);
    },
    [deleteAlarm]
  );

  const upcomingText = upcoming
    ? (() => {
        const { time, period } = formatTime(upcoming.alarm.hour, upcoming.alarm.minute);
        return `Next: ${time} ${period} · in ${timeUntil(upcoming.at)}`;
      })()
    : 'No upcoming alarms';

  return (
    <View style={styles.screen}>
      <ScreenHeader overline={`${activeCount} active of ${alarms.length}`} title="Alarm ⏰">
        <View style={styles.nextCard}>
          <Ionicons name="alarm-outline" size={20} color={colors.white} />
          <Text style={styles.nextText}>{upcomingText}</Text>
        </View>
      </ScreenHeader>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color={colors.primary} />
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => (
            <AlarmItem alarm={item} onToggle={toggleAlarm} onEdit={setEditing} onDelete={handleDelete} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyCircle}>
                <Ionicons name="alarm-outline" size={42} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No alarms yet</Text>
              <Text style={styles.emptySub}>Tap the + button to set a daily, fixed-date or one-time alarm.</Text>
            </View>
          }
          contentContainerStyle={[styles.list, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Pressable
        onPress={() => setEditing('new')}
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.94 }] }]}
        accessibilityLabel="Add alarm"
      >
        <Ionicons name="add" size={30} color={colors.white} />
      </Pressable>

      <AlarmEditorModal alarm={editing} onClose={() => setEditing(null)} onSave={handleSave} onDelete={handleDelete} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 14,
  },
  nextText: { color: colors.white, fontSize: 14, fontWeight: '700', flex: 1 },
  list: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingTop: 16, paddingBottom: 110 },
  empty: { alignItems: 'center', paddingVertical: 56, paddingHorizontal: 24, gap: 8 },
  emptyCircle: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  emptySub: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    shadowOpacity: 0.3,
    elevation: 8,
  },
});
