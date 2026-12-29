import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { formatBDT } from '../utils/format';

interface AdjustBalanceModalProps {
  isOpen: boolean;
  initialBalance: number;
  totalIncome: number;
  totalExpense: number;
  onClose: () => void;
  onSaveInitialBalance: (nextInitialBalance: number) => Promise<void> | void;
}

export function AdjustBalanceModal({
  isOpen,
  initialBalance,
  totalIncome,
  totalExpense,
  onClose,
  onSaveInitialBalance,
}: AdjustBalanceModalProps) {
  const [mode, setMode] = useState<'starting' | 'current'>('current');
  const [inputValue, setInputValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const netAllTime = totalIncome - totalExpense;
  const currentCalculated = initialBalance + netAllTime;

  useEffect(() => {
    if (!isOpen) return;
    setMode('current');
    setInputValue(String(currentCalculated));
    setError('');
    setSaving(false);
  }, [isOpen, currentCalculated]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parsedInput = parseFloat(inputValue);
  const validNumber = Number.isFinite(parsedInput) ? parsedInput : 0;

  const previewStarting =
    mode === 'starting' ? validNumber : validNumber - netAllTime;
  const previewCurrent =
    mode === 'starting' ? validNumber + netAllTime : validNumber;

  const handleModeChange = (nextMode: 'starting' | 'current') => {
    setMode(nextMode);
    if (nextMode === 'starting') {
      setInputValue(String(Math.round(previewStarting * 100) / 100));
    } else {
      setInputValue(String(Math.round(previewCurrent * 100) / 100));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(parsedInput)) {
      setError('Enter a valid amount.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const finalInitial = Math.round(previewStarting * 100) / 100;
      await onSaveInitialBalance(finalInitial);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update balance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="balance-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-[#121826] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-4">
          <h2
            id="balance-modal-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Adjust Wallet Balance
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

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Mode Switch */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#182032]">
            <button
              type="button"
              onClick={() => handleModeChange('current')}
              className={`h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'current'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Set Current Wallet
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('starting')}
              className={`h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'starting'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Set Starting Balance
            </button>
          </div>

          <div>
            <label
              htmlFor="balance-amount"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
            >
              {mode === 'current'
                ? 'Actual Current Balance (৳)'
                : 'Starting Balance (৳)'}
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 text-xl font-bold text-slate-400 dark:text-slate-500 pointer-events-none">
                ৳
              </span>
              <input
                id="balance-amount"
                type="number"
                step="any"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (error) setError('');
                }}
                className="w-full h-13 pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-[#182032] border border-transparent focus:border-emerald-500/60 text-xl font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-50 outline-none transition-colors"
              />
            </div>
          </div>

          {/* Calculation Preview */}
          <div className="rounded-xl bg-slate-50 dark:bg-[#0F1522] border border-slate-200/80 dark:border-slate-800/80 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>Starting Balance</span>
              <span className="font-mono-num tabular-nums font-medium text-slate-900 dark:text-slate-200">
                {formatBDT(previewStarting)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>All-Time Net (Income - Expense)</span>
              <span className="font-mono-num tabular-nums font-medium text-slate-900 dark:text-slate-200">
                {formatBDT(netAllTime, { showSign: true })}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between font-semibold text-slate-900 dark:text-slate-100">
              <span>Current Balance</span>
              <span className="font-mono-num tabular-nums">
                {formatBDT(previewCurrent)}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Updating...' : 'Save Balance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
