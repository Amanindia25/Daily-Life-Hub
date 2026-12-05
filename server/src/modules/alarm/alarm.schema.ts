import type { Schema } from '../../lib/validate.js';

/** Validation rules for an Alarm (see alarm.types.ts). */
export const alarmSchema = {
  label: { type: 'string', nullable: true },
  type: { type: 'string', enum: ['daily', 'date', 'once'], required: true },
  hour: { type: 'number', min: 0, max: 23, required: true },
  minute: { type: 'number', min: 0, max: 59, required: true },
  date: { type: 'string', nullable: true },
  ringtone: { type: 'string', nullable: true },
  enabled: { type: 'boolean', nullable: true },
  notificationId: { type: 'string', nullable: true },
  fireAt: { type: 'string', nullable: true },
} satisfies Schema;
