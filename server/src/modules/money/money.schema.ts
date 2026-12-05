import type { Schema } from '../../lib/validate.js';

/** Validation rules for a Money transaction (see money.types.ts). */
export const transactionSchema = {
  type: { type: 'string', enum: ['credit', 'debit'], required: true },
  amount: { type: 'number', min: 0, required: true },
  account: { type: 'string', enum: ['cash', 'bank'], nullable: true },
  date: { type: 'string', nullable: true },
  time: { type: 'object', nullable: true },
  source: { type: 'string', nullable: true },
  purpose: { type: 'string', nullable: true },
} satisfies Schema;
