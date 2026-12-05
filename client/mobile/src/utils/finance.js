export function formatMoney(amount) {
  const value = Number(amount);
  return `₹${(Number.isFinite(value) ? value : 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function getOutstanding(entry) {
  return Math.max(
    0,
    Number(entry.amount) - (entry.settlements || []).reduce((total, item) => total + Number(item.amount), 0)
  );
}

export function summarizeFinance(transactions) {
  const summary = {
    cash: 0,
    bank: 0,
    credited: { cash: 0, bank: 0, total: 0 },
    debited: { cash: 0, bank: 0, total: 0 },
  };

  const apply = (type, account, amount) => {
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
