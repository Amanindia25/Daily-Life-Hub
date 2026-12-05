import { createCrudService } from '../../lib/crud.js';
import { transactionSchema } from './money.schema.js';

/** Business logic and data access for transactions. */
export const moneyService = createCrudService({
  collection: 'money',
  schema: transactionSchema,
  label: 'Transaction',
});
