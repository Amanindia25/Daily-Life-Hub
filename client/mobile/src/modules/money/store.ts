import { createJsonStore } from '../../services/storage';
import type { Transaction } from './money.types';
import seed from './data/money.json';

// Local file on the device; synced to the server's "money" collection.
export const moneyStore = createJsonStore<Transaction>('money.json', seed);
