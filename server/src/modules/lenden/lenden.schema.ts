import type { Schema } from '../../lib/validate.js';

/** Validation rules for Len Den (Khata) entries (see lenden.types.ts). */
export const settlementSchema = {
  amount: { type: 'number', min: 0, required: true },
  account: { type: 'string', enum: ['cash', 'online'], nullable: true },
  date: { type: 'string', nullable: true },
  time: { type: 'object', nullable: true },
} satisfies Schema;

export const khataEntrySchema = {
  type: { type: 'string', enum: ['borrowed', 'lent'], required: true },
  amount: { type: 'number', min: 0, required: true },
  name: { type: 'string', required: true },
  contact: { type: 'string', nullable: true },
  account: { type: 'string', enum: ['cash', 'online'], nullable: true },
  date: { type: 'string', nullable: true },
  time: { type: 'object', nullable: true },
  dueDate: { type: 'string', nullable: true },
  dueTime: { type: 'object', nullable: true },
  settlements: { type: 'array', items: settlementSchema, nullable: true },
} satisfies Schema;
