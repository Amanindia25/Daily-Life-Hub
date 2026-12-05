/** Len Den (Khata) module data types. Keep client and server copies identical. */

export type KhataType = 'borrowed' | 'lent';
export type KhataAccount = 'cash' | 'online';

export interface TimeOfDay {
  hour: number;
  minute: number;
}

/** A part-payment against an entry. */
export interface Settlement {
  id: string;
  amount: number;
  account: KhataAccount;
  date: string;
  time: TimeOfDay;
  createdAt: string;
}

export interface KhataEntry {
  id: string;
  type: KhataType;
  amount: number;
  /** the other person */
  name: string;
  contact: string;
  account: KhataAccount;
  date: string;
  time: TimeOfDay;
  dueDate: string;
  dueTime: TimeOfDay;
  settlements: Settlement[];
  createdAt: string;
  /** set by the server on create / update */
  updatedAt?: string;
}
