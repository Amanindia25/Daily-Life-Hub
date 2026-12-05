import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import ScreenHeader, { MAX_CONTENT_WIDTH } from '../../components/ScreenHeader';
import TodoInput from './components/TodoInput';
import FilterBar, { type TodoFilter } from './components/FilterBar';
import TodoItem from './components/TodoItem';
import EditTodoModal from './components/EditTodoModal';
import EmptyState from '../../components/EmptyState';
import { useTodos } from './hooks/useTodos';
import { speakText, stopSpeaking } from '../../services/speech';
import { colors, radius } from '../../theme';
import { formatDate, formatLongToday, todayKey, type DateKey } from '../../utils/date';
import type { Todo } from './todo.types';
import type { TodoChanges } from './hooks/useTodos';

function matchesFilter(todo: Todo, filter: TodoFilter, today: DateKey): boolean {
  switch (filter) {
    case 'pending':
      return !todo.completed;
    case 'completed':
      return todo.completed;
    case 'today':
      return todo.dueDate === today;
    case 'past':
      return todo.dueDate < today;
    default:
      return true;
  }
}

export default function TodoScreen() {
  const { width } = useWindowDimensions();
  const gutter = width >= 600 ? 24 : 16;

  const { todos, loading, addTodo, updateTodo, toggleTodo, deleteTodo } = useTodos();
  const [filter, setFilter] = useState<TodoFilter>('all');
  const [selectedDate, setSelectedDate] = useState<DateKey | null>(null);
  const [editing, setEditing] = useState<Todo | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => () => stopSpeaking(), []);

  const today = todayKey();

  // Todos limited by the date filter; status filters are applied on top of these.
  const dateScoped = useMemo(
    () => (selectedDate ? todos.filter((t) => t.dueDate === selectedDate) : todos),
    [todos, selectedDate]
  );

  const counts = useMemo(() => {
    const c: Record<TodoFilter, number> = { all: dateScoped.length, pending: 0, completed: 0, today: 0, past: 0 };
    dateScoped.forEach((t) => {
      if (t.completed) c.completed += 1;
      else c.pending += 1;
      if (t.dueDate === today) c.today += 1;
      if (t.dueDate < today) c.past += 1;
    });
    return c;
  }, [dateScoped, today]);

  const visibleTodos = useMemo(
    () =>
      dateScoped
        .filter((t) => matchesFilter(t, filter, today))
        .filter((t) => {
          const query = search.trim().toLocaleLowerCase();
          return !query || `${t.title} ${t.description || ''}`.toLocaleLowerCase().includes(query);
        })
        .sort(
          (a, b) =>
            Number(a.completed) - Number(b.completed) ||
            a.dueDate.localeCompare(b.dueDate) ||
            b.createdAt.localeCompare(a.createdAt)
        ),
    [dateScoped, filter, today, search]
  );

  const doneCount = todos.filter((t) => t.completed).length;
  const progress = todos.length ? doneCount / todos.length : 0;

  const handleToggle = useCallback(
    (id: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      toggleTodo(id).catch((error: unknown) => Alert.alert('Could not update todo', (error instanceof Error && error.message) || 'Please try again.'));
    },
    [toggleTodo]
  );

  const handleDelete = useCallback(
    (todo: Todo) => {
      Alert.alert('Delete todo?', `"${todo.title}" will be removed permanently.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (speakingId === todo.id) stopSpeaking();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            deleteTodo(todo.id).catch((error: unknown) => Alert.alert('Could not delete todo', (error instanceof Error && error.message) || 'Please try again.'));
          },
        },
      ]);
    },
    [deleteTodo, speakingId]
  );

  const handleSpeak = useCallback(
    (todo: Todo) => {
      if (speakingId === todo.id) {
        stopSpeaking();
        setSpeakingId(null);
        return;
      }
      setSpeakingId(todo.id);
      const status = todo.completed ? 'Completed' : 'Pending';
      speakText(`${todo.title}. Due ${formatDate(todo.dueDate)}. ${todo.description || ''} ${status}.`, {
        language: todo.language === 'hi' ? 'hi-IN' : 'en-US',
        onDone: () => setSpeakingId((cur) => (cur === todo.id ? null : cur)),
      });
    },
    [speakingId]
  );

  const handleSave = useCallback(
    (id: string, changes: TodoChanges) => {
      return updateTodo(id, changes);
    },
    [updateTodo]
  );

  const listHeader = (
    <View style={styles.listHeader}>
      <TodoInput onAdd={addTodo} />
      <View style={styles.searchBox}>
        <Ionicons name="search" size={19} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search todos"
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search todos"
        />
      </View>
      <FilterBar
        filter={filter}
        onFilterChange={setFilter}
        counts={counts}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
      />
      <Text style={styles.sectionTitle}>
        {visibleTodos.length} {visibleTodos.length === 1 ? 'task' : 'tasks'}
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader overline={formatLongToday()} title="Todo List 👋">
        <View style={styles.statsRow}>
          <Stat label="Total" value={todos.length} />
          <Stat label="Pending" value={todos.length - doneCount} />
          <Stat label="Completed" value={doneCount} />
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
        <Text style={styles.progressText}>{Math.round(progress * 100)}% completed</Text>
      </ScreenHeader>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color={colors.primary} />
      ) : (
        <FlatList
          data={visibleTodos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TodoItem
              todo={item}
              speaking={speakingId === item.id}
              onToggle={handleToggle}
              onEdit={setEditing}
              onDelete={handleDelete}
              onSpeak={handleSpeak}
            />
          )}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={<EmptyState filtered={todos.length > 0} />}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          contentContainerStyle={[styles.listContent, { paddingHorizontal: gutter }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      )}

      <EditTodoModal key={editing?.id || 'closed'} todo={editing} onClose={() => setEditing(null)} onSave={handleSave} />
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.md, paddingVertical: 10, alignItems: 'center' },
  statValue: { color: colors.white, fontSize: 20, fontWeight: '800' },
  statLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', marginTop: 16, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.white },
  progressText: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600', marginTop: 6 },
  listContent: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingTop: 16, paddingBottom: 24 },
  listHeader: { gap: 16, marginBottom: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, minHeight: 48, color: colors.text, fontSize: 15 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
});
