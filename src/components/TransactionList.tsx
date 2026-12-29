import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Transaction, TypeFilter } from '../types';
import {
  ALL_CATEGORIES,
  getCategoryColor,
  getCategoryIcon,
} from '../constants/categories';
import {
  exportTransactionsToCSV,
  formatBDT,
  formatDateHeading,
  formatMonthLabel,
} from '../utils/format';

interface TransactionListProps {
  transactions: Transaction[];
  selectedMonth: string;
  onEdit: (tx: Transaction) => void;
  onDelete: (txId: string) => Promise<void> | void;
  onOpenAdd: () => void;
}

export function TransactionList({
  transactions,
  selectedMonth,
  onEdit,
  onDelete,
  onOpenAdd,
}: TransactionListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const availableCategories = useMemo(() => {
    const unique = new Set<string>();
    transactions.forEach((tx) => unique.add(tx.category));
    const ordered = ALL_CATEGORIES.map((c) => c.id).filter((id) => unique.has(id));
    unique.forEach((id) => {
      if (!ordered.includes(id)) ordered.push(id);
    });
    return ordered;
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (q) {
        const matchNote = tx.note.toLowerCase().includes(q);
        const matchCat = tx.category.toLowerCase().includes(q);
        if (!matchNote && !matchCat) return false;
      }
      return true;
    });
  }, [transactions, searchQuery, typeFilter, categoryFilter]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<
      string,
      { date: string; items: Transaction[]; net: number }
    >();

    filteredTransactions.forEach((tx) => {
      const existing = groups.get(tx.date);
      const delta = tx.type === 'income' ? tx.amount : -tx.amount;
      if (existing) {
        existing.items.push(tx);
        existing.net += delta;
      } else {
        groups.set(tx.date, {
          date: tx.date,
          items: [tx],
          net: delta,
        });
      }
    });

    return Array.from(groups.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredTransactions]);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const periodLabel = selectedMonth === 'all' ? 'All Time' : formatMonthLabel(selectedMonth);

  return (
    <section
      aria-label="Transaction history"
      className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800/80 rounded-2xl overflow-hidden"
    >
      {/* Header & Actions */}
      <div className="p-5 border-b border-slate-200 dark:border-slate-800/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Transactions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {filteredTransactions.length}{' '}
              {filteredTransactions.length === 1 ? 'record' : 'records'} · {periodLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => exportTransactionsToCSV(filteredTransactions, selectedMonth)}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes or category..."
              aria-label="Search transactions"
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-100 dark:bg-[#182032] border border-transparent focus:border-emerald-500/60 focus:bg-white dark:focus:bg-[#182032] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Interactive Filter Chips & Category Select */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#182032]">
              {(['all', 'expense', 'income'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === type
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#182032] border border-transparent focus:border-emerald-500/60 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
            >
              <option value="all">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grouped Transaction Rows */}
      {groupedByDate.length === 0 ? (
        <div className="py-14 px-6 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {transactions.length === 0
              ? `No transactions recorded for ${periodLabel}`
              : 'No matching transactions found'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {transactions.length === 0
              ? 'Log an expense or income in seconds using the button below.'
              : 'Try clearing your search or switching category filters.'}
          </p>
          {transactions.length === 0 ? (
            <button
              type="button"
              onClick={onOpenAdd}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Transaction</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('all');
                setCategoryFilter('all');
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {groupedByDate.map((group) => (
            <div key={group.date}>
              {/* Date Group Header */}
              <div className="px-5 py-2.5 bg-slate-50/80 dark:bg-[#0F1522] flex items-center justify-between gap-4 text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-400">
                  {formatDateHeading(group.date)}
                </span>
                <span
                  className={`font-mono-num tabular-nums font-medium ${
                    group.net >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {formatBDT(group.net, { showSign: true })}
                </span>
              </div>

              {/* Rows */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {group.items.map((tx) => {
                  const Icon = getCategoryIcon(tx.category);
                  const catColor = getCategoryColor(tx.category);
                  const isConfirming = confirmDeleteId === tx.id;
                  const isDeleting = deletingId === tx.id;

                  return (
                    <div
                      key={tx.id}
                      className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: `${catColor}18`,
                            color: catColor,
                          }}
                        >
                          <Icon className="w-[18px] h-[18px]" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {tx.note || tx.category}
                          </p>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            <span className="truncate">{tx.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{tx.type === 'income' ? 'Income' : 'Expense'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <span
                          className={`text-sm font-semibold font-mono-num tabular-nums ${
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatBDT(tx.amount)}
                        </span>

                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleConfirmDelete(tx.id)}
                              aria-label="Confirm delete"
                              className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Delete</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              aria-label="Cancel delete"
                              className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => onEdit(tx)}
                              aria-label={`Edit ${tx.note || tx.category}`}
                              className="min-h-[40px] min-w-[40px] rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              aria-label={`Delete ${tx.note || tx.category}`}
                              className="min-h-[40px] min-w-[40px] rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
