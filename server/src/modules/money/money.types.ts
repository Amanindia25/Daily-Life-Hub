/** Money Management module data types. Keep client and server copies identical. */

export type TransactionType = 'credit' | 'debit';
export type MoneyAccount = 'cash' | 'bank';

export interface TimeOfDay {
  hour: number;
  minute: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  account: MoneyAccount;
  /** YYYY-MM-DD */
  date: string;
  time: TimeOfDay;
  /** where the money came from (credit) */
  source: string;
  /** what the money was spent on (debit) */
  purpose: string;
  createdAt: string;
  /** set by the server on create / update */
  updatedAt?: string;
}
