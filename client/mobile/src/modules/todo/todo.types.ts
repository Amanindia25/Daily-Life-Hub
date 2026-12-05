/** Todo module data types. Keep client and server copies identical. */

export type TodoPriority = 'low' | 'medium' | 'high';
export type TodoLanguage = 'en' | 'hi';

export interface TimeOfDay {
  hour: number;
  minute: number;
}

export interface Todo {
  id: string;
  title: string;
  description?: string;
  /** YYYY-MM-DD */
  dueDate: string;
  dueTime?: TimeOfDay | null;
  language?: TodoLanguage;
  priority?: TodoPriority;
  completed: boolean;
  reminderEnabled?: boolean;
  reminderHour?: number;
  reminderMinute?: number;
  reminderNotificationId?: string | null;
  /** ISO timestamp */
  createdAt: string;
  /** ISO timestamp */
  updatedAt: string;
}
