import { createCrudService } from '../../lib/crud.js';
import { transactionSchema } from './money.schema.js';
import type { Transaction } from './money.types.js';

/** Business logic and data access for transactions. */
export const moneyService = createCrudService<Transaction>({
  collection: 'money',
  schema: transactionSchema,
  label: 'Transaction',
});
