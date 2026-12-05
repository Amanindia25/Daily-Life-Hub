import { useCallback, useEffect, useMemo, useState } from 'react';
import { moneyStore } from '../modules/money/store';
import { khataStore } from '../modules/lenden/store';
import { getOutstanding, summarizeFinance, type FinanceSummary } from '../utils/finance';
import type { Transaction } from '../modules/money/money.types';
import type { KhataEntry, Settlement } from '../modules/lenden/lenden.types';

/** Data for a new Money Management transaction (id and createdAt are added). */
export type TransactionInput = Omit<Transaction, 'id' | 'createdAt'>;
/** Data for a new Khata entry (id, settlements and createdAt are added). */
export type KhataEntryInput = Omit<KhataEntry, 'id' | 'settlements' | 'createdAt'>;
/** Data for a part-payment against a Khata entry (id and createdAt are added). */
export type SettlementInput = Omit<Settlement, 'id' | 'createdAt'>;

/**
 * Shared Money Management + Len Den state (App passes it to MoneyScreen and
 * KhataScreen as the `finance` prop). The add/record functions throw an Error
 * with a readable message when the amount is invalid.
 */
export interface FinanceLedger {
  transactions: Transaction[];
  entries: KhataEntry[];
  loading: boolean;
  summary: FinanceSummary;
  addTransaction: (data: TransactionInput) => void;
  deleteTransaction: (id: string) => void;
  addEntry: (data: KhataEntryInput) => void;
  recordSettlement: (id: string, data: SettlementInput) => void;
  deleteEntry: (id: string) => void;
}

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function validateAmount(amount: number | string): number {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) throw new Error('Enter an amount greater than zero.');
  return value;
}

export function useFinanceLedger(): FinanceLedger {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [entries, setEntries] = useState<KhataEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([moneyStore.load(), khataStore.load()]).then(([money, khata]: [Transaction[], KhataEntry[]]) => {
      setTransactions(money);
      setEntries(khata);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!loading) moneyStore.save(transactions);
  }, [transactions, loading]);

  useEffect(() => {
    if (!loading) khataStore.save(entries);
  }, [entries, loading]);

  const addTransaction = useCallback((data: TransactionInput) => {
    const transaction: Transaction = {
      ...data,
      id: makeId(),
      amount: validateAmount(data.amount),
      createdAt: new Date().toISOString(),
    };
    setTransactions((current) => [transaction, ...current]);
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((current) => current.filter((transaction) => transaction.id !== id));
  }, []);

  const addEntry = useCallback((data: KhataEntryInput) => {
    const entry: KhataEntry = {
      ...data,
      id: makeId(),
      amount: validateAmount(data.amount),
      settlements: [],
      createdAt: new Date().toISOString(),
    };
    setEntries((current) => [entry, ...current]);
  }, []);

  const recordSettlement = useCallback(
    (id: string, data: SettlementInput) => {
      const amount = validateAmount(data.amount);
      const entry = entries.find((item) => item.id === id);
      if (!entry) throw new Error('This Khata entry no longer exists.');
      if (amount > getOutstanding(entry)) throw new Error('The amount cannot be more than the remaining balance.');
      const settlement: Settlement = { ...data, id: makeId(), amount, createdAt: new Date().toISOString() };
      setEntries((current) =>
        current.map((item) =>
          item.id === id ? { ...item, settlements: [...(item.settlements || []), settlement] } : item
        )
      );
    },
    [entries]
  );

  const deleteEntry = useCallback((id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const summary = useMemo(() => summarizeFinance(transactions), [transactions]);

  return {
    transactions,
    entries,
    loading,
    summary,
    addTransaction,
    deleteTransaction,
    addEntry,
    recordSettlement,
    deleteEntry,
  };
}
