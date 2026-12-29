import type { Transaction } from '../types';

const bdtFormatter = new Intl.NumberFormat('en-BD', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat('en-BD', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatBDT(amount: number, options?: { showSign?: boolean; compact?: boolean }): string {
  const value = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(value);
  const formatted = options?.compact ? compactFormatter.format(Math.round(abs)) : bdtFormatter.format(abs);
  if (value < 0) {
    return `-৳${formatted}`;
  }
  if (options?.showSign && value > 0) {
    return `+৳${formatted}`;
  }
  return `৳${formatted}`;
}

export function formatCompactAxisBDT(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 100000) {
    return `৳${(amount / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (abs >= 1000) {
    return `৳${(amount / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `৳${amount}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayISO().slice(0, 7);
}

export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'all') return 'All Time';
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatShortMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short' });
}

export function formatDateHeading(dateStr: string): string {
  const today = getTodayISO();
  const todayDate = new Date(`${today}T00:00:00`);
  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(todayDate.getDate() - 1);
  const yesterday = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;

  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;

  const formatted = parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (dateStr === today) return `Today · ${formatted}`;
  if (dateStr === yesterday) return `Yesterday · ${formatted}`;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getRecentMonthKeys(count = 12): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    keys.push(`${y}-${m}`);
  }
  return keys;
}

export function exportTransactionsToCSV(transactions: Transaction[], monthKey: string): void {
  const headers = ['Date', 'Type', 'Category', 'Note', 'Amount (BDT)'];
  const escapeCell = (val: string) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => [
    escapeCell(tx.date),
    escapeCell(tx.type === 'income' ? 'Income' : 'Expense'),
    escapeCell(tx.category),
    escapeCell(tx.note || '-'),
    String(tx.amount),
  ]);

  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `takaledger-${monthKey === 'all' ? 'all-time' : monthKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
