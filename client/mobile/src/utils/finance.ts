import type { MoneyAccount, Transaction, TransactionType } from '../modules/money/money.types';
import type { KhataEntry, Settlement } from '../modules/lenden/lenden.types';

/** Money that came in (credited) or went out (debited), per account and in total. */
export interface FinanceFlow {
  cash: number;
  bank: number;
  total: number;
}

/** Balances and totals computed from all Money Management transactions. */
export interface FinanceSummary {
  cash: number;
  bank: number;
  credited: FinanceFlow;
  debited: FinanceFlow;
}

/** What getOutstanding needs from a Khata entry (settlements may be missing in old data). */
export type OutstandingSource = Pick<KhataEntry, 'amount'> & {
  settlements?: readonly Pick<Settlement, 'amount'>[] | null;
};

export function formatMoney(amount: number | string | null | undefined): string {
  const value = Number(amount);
  return `₹${(Number.isFinite(value) ? value : 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function getOutstanding(entry: OutstandingSource): number {
  return Math.max(
    0,
    Number(entry.amount) - (entry.settlements || []).reduce((total, item) => total + Number(item.amount), 0)
  );
}

export function summarizeFinance(transactions: readonly Transaction[]): FinanceSummary {
  const summary: FinanceSummary = {
    cash: 0,
    bank: 0,
    credited: { cash: 0, bank: 0, total: 0 },
    debited: { cash: 0, bank: 0, total: 0 },
  };

  const apply = (type: TransactionType, account: MoneyAccount, amount: number) => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || !['cash', 'bank'].includes(account)) return;
    const isCredit = type === 'credit';
    const direction = isCredit ? 1 : -1;
    summary[account] += direction * value;
    const group = isCredit ? summary.credited : summary.debited;
    group[account] += value;
    group.total += value;
  };

  transactions.forEach((transaction) => {
    apply(transaction.type, transaction.account, transaction.amount);
  });

  return summary;
}
