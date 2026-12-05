import type { Schema } from '../../lib/validate.js';

/** Validation rules for a Todo (see todo.types.ts). */
export const todoSchema = {
  title: { type: 'string', required: true },
  description: { type: 'string', nullable: true },
  dueDate: { type: 'string', nullable: true },
  dueTime: { type: 'object', nullable: true },
  language: { type: 'string', enum: ['en', 'hi'], nullable: true },
  priority: { type: 'string', enum: ['low', 'medium', 'high'], nullable: true },
  completed: { type: 'boolean', nullable: true },
  reminderEnabled: { type: 'boolean', nullable: true },
  reminderHour: { type: 'number', min: 0, max: 23, nullable: true },
  reminderMinute: { type: 'number', min: 0, max: 59, nullable: true },
  reminderNotificationId: { type: 'string', nullable: true },
} satisfies Schema;
