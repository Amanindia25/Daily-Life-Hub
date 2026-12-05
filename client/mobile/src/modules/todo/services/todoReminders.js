import * as Notifications from 'expo-notifications';
import { isNotificationsSupported, TODO_CHANNEL_ID } from '../../../services/notifications';
import { formatDate, fromKey } from '../../../utils/date';

export async function scheduleTodoReminder(todo) {
  if (!isNotificationsSupported) {
    throw new Error('Todo reminders are only available on Android and iOS.');
  }
  const fireAt = fromKey(todo.dueDate);
  fireAt.setHours(todo.reminderHour, todo.reminderMinute, 0, 0);
  if (fireAt <= new Date()) {
    throw new Error('Choose a reminder time in the future.');
  }

  const { status } = await Notifications.getPermissionsAsync();
  const permission = status === 'granted' ? { status } : await Notifications.requestPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new Error('Allow notifications to set a todo reminder.');
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Todo reminder: ${todo.title}`,
      body: todo.description || `Due ${formatDate(todo.dueDate)}`,
      sound: true,
      priority: Notifications.AndroidNotificationPriority.HIGH,
      data: { type: 'todo-reminder', todoId: todo.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      channelId: TODO_CHANNEL_ID,
    },
  });
}

export async function cancelTodoReminder(notificationId) {
  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }
}
