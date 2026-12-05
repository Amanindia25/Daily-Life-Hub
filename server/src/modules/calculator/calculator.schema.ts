import type { Schema } from '../../lib/validate.js';

/**
 * Validation rules for a Calculation (see calculator.types.ts).
 * `result` is a string for 'basic' and an object for 'age', so it is not
 * type-checked here.
 */
export const calculationSchema = {
  type: { type: 'string', enum: ['basic', 'age'], required: true },
  expression: { type: 'string', nullable: true },
  from: { type: 'string', nullable: true },
  to: { type: 'string', nullable: true },
  note: { type: 'string', nullable: true },
} satisfies Schema;
