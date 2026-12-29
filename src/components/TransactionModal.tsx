import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Transaction, TransactionType } from '../types';
import { getCategoriesByType, getCategoryIcon } from '../constants/categories';
import { getTodayISO } from '../utils/format';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: string;
    note: string;
    date: string;
  }) => Promise<void> | void;
}

const QUICK_AMOUNTS = [50, 100, 500, 1000];

export function TransactionModal({
  isOpen,
  editingTransaction,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState('Food & Tea');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountStr(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setNote(editingTransaction.note);
      setDate(editingTransaction.date);
    } else {
      setType('expense');
      setAmountStr('');
      setCategory('Food & Tea');
      setNote('');
      setDate(getTodayISO());
    }
    setError('');
    setSaving(false);

    const timer = setTimeout(() => {
      amountInputRef.current?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, [isOpen, editingTransaction]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const categories = getCategoriesByType(type);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const validCategories = getCategoriesByType(nextType);
    if (!validCategories.some((c) => c.id === category)) {
      setCategory(validCategories[0].id);
    }
  };

  const handleQuickAddAmount = (delta: number) => {
    const current = parseFloat(amountStr) || 0;
    setAmountStr(String(current + delta));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amountStr);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid amount greater than ৳0.');
      amountInputRef.current?.focus();
      return;
    }
    if (!date) {
      setError('Please select a date.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        id: editingTransaction?.id,
        type,
        amount: Math.round(numericAmount * 100) / 100,
        category,
        note: note.trim(),
        date,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-[#121826] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grabber */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-4">
          <h2
            id="tx-modal-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingTransaction ? 'Edit Transaction' : 'Quick Add Transaction'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] -mr-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto">
          {/* Type Toggle */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#182032]">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`h-10 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`h-10 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Income
            </button>
          </div>

          {/* Amount Input */}
          <div>
            <label
              htmlFor="tx-amount"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Amount (BDT)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 text-2xl font-bold text-slate-400 dark:text-slate-500 pointer-events-none">
                ৳
              </span>
              <input
                ref={amountInputRef}
                id="tx-amount"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  if (error) setError('');
                }}
                placeholder="0"
                className="w-full h-14 pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-[#182032] border border-transparent focus:border-emerald-500/60 focus:bg-white dark:focus:bg-[#182032] text-2xl font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-50 placeholder:text-slate-300 dark:placeholder:text-slate-600 outline-none transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickAddAmount(amt)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium font-mono-num tabular-nums bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  +৳{amt}
                </button>
              ))}
            </div>
          </div>

          {/* Category Grid */}
          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Category
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categories.map((cat) => {
                const Icon = getCategoryIcon(cat.id);
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? type === 'income'
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#182032]/60 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-medium truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7">
              <label
                htmlFor="tx-note"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Short Note
              </label>
              <input
                id="tx-note"
                type="text"
                maxLength={120}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  type === 'expense' ? 'e.g., Cha & snacks' : 'e.g., Client advance'
                }
                className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-[#182032] border border-transparent focus:border-emerald-500/60 focus:bg-white dark:focus:bg-[#182032] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition-colors"
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-[#182032] border border-transparent focus:border-emerald-500/60 focus:bg-white dark:focus:bg-[#182032] text-sm text-slate-900 dark:text-slate-100 outline-none transition-colors"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`h-11 px-6 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer ${
                type === 'income'
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
              }`}
            >
              {saving
                ? 'Saving...'
                : editingTransaction
                ? 'Update Entry'
                : `Save ${type === 'income' ? 'Income' : 'Expense'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
