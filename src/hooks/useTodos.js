import { useCallback, useEffect, useState } from 'react';
import { todoStore } from '../services/storage';
import { notify } from '../services/notifications';
import { cancelTodoReminder, scheduleTodoReminder } from '../services/todoReminders';

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function useTodos() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    todoStore.load().then((data) => {
      setTodos(data);
      setLoading(false);
    });
  }, []);

  // Persist every change to the JSON file once the initial load is done.
  useEffect(() => {
    if (!loading) todoStore.save(todos);
  }, [todos, loading]);

  const addTodo = useCallback(async (data) => {
    const now = new Date().toISOString();
    let todo = {
      ...data,
      id: makeId(),
      title: data.title.trim(),
      description: data.description.trim(),
      completed: false,
      createdAt: now,
      updatedAt: now,
      reminderNotificationId: null,
    };
    if (todo.reminderEnabled) {
      todo = { ...todo, reminderNotificationId: await scheduleTodoReminder(todo) };
    }
    setTodos((prev) => [todo, ...prev]);
    notify('✅ Todo added', todo.title);
    return true;
  }, []);

  const updateTodo = useCallback(
    async (id, changes) => {
      const current = todos.find((t) => t.id === id);
      if (!current) return;
      const updated = { ...current, ...changes, updatedAt: new Date().toISOString() };
      updated.reminderNotificationId =
        updated.reminderEnabled && !updated.completed ? await scheduleTodoReminder(updated) : null;
      try {
        await cancelTodoReminder(current.reminderNotificationId);
      } catch (error) {
        await cancelTodoReminder(updated.reminderNotificationId);
        throw error;
      }
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
      notify('✏️ Todo updated', updated.title);
    },
    [todos]
  );

  const toggleTodo = useCallback(
    async (id) => {
      const current = todos.find((t) => t.id === id);
      if (!current) return;
      const completed = !current.completed;
      const reminderNotificationId = completed
        ? null
        : current.reminderEnabled
          ? await scheduleTodoReminder(current)
          : null;
      if (completed) await cancelTodoReminder(current.reminderNotificationId);
      setTodos((prev) =>
        prev.map((t) => (t.id === id ? { ...t, completed, reminderNotificationId, updatedAt: new Date().toISOString() } : t))
      );
      notify(completed ? '🎉 Todo completed' : '↩️ Todo marked pending', current.title);
    },
    [todos]
  );

  const deleteTodo = useCallback(
    async (id) => {
      const current = todos.find((t) => t.id === id);
      if (!current) return;
      await cancelTodoReminder(current.reminderNotificationId);
      setTodos((prev) => prev.filter((t) => t.id !== id));
      notify('🗑️ Todo deleted', current.title);
    },
    [todos]
  );

  return { todos, loading, addTodo, updateTodo, toggleTodo, deleteTodo };
}
