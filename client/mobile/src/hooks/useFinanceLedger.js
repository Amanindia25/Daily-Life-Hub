import { useCallback, useEffect, useMemo, useState } from 'react';
import { moneyStore } from '../modules/money/store';
import { khataStore } from '../modules/lenden/store';
import { getOutstanding, summarizeFinance } from '../utils/finance';

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function validateAmount(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) throw new Error('Enter an amount greater than zero.');
  return value;
}

export function useFinanceLedger() {
  const [transactions, setTransactions] = useState([]);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([moneyStore.load(), khataStore.load()]).then(([money, khata]) => {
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

  const addTransaction = useCallback((data) => {
    const transaction = {
      ...data,
      id: makeId(),
      amount: validateAmount(data.amount),
      createdAt: new Date().toISOString(),
    };
    setTransactions((current) => [transaction, ...current]);
  }, []);

  const deleteTransaction = useCallback((id) => {
    setTransactions((current) => current.filter((transaction) => transaction.id !== id));
  }, []);

  const addEntry = useCallback((data) => {
    const entry = {
      ...data,
      id: makeId(),
      amount: validateAmount(data.amount),
      settlements: [],
      createdAt: new Date().toISOString(),
    };
    setEntries((current) => [entry, ...current]);
  }, []);

  const recordSettlement = useCallback(
    (id, data) => {
      const amount = validateAmount(data.amount);
      const entry = entries.find((item) => item.id === id);
      if (!entry) throw new Error('This Khata entry no longer exists.');
      if (amount > getOutstanding(entry)) throw new Error('The amount cannot be more than the remaining balance.');
      const settlement = { ...data, id: makeId(), amount, createdAt: new Date().toISOString() };
      setEntries((current) =>
        current.map((item) =>
          item.id === id ? { ...item, settlements: [...(item.settlements || []), settlement] } : item
        )
      );
    },
    [entries]
  );

  const deleteEntry = useCallback((id) => {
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
