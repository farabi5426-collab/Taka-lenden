import { ArrowDownLeft, ArrowUpRight, SlidersHorizontal, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { formatBDT, formatMonthLabel } from '../utils/format';

interface SummaryCardsProps {
  currentBalance: number;
  initialBalance: number;
  periodIncome: number;
  periodExpense: number;
  incomeCount: number;
  expenseCount: number;
  selectedMonth: string;
  onOpenAdjustBalance: () => void;
}

export function SummaryCards({
  currentBalance,
  initialBalance,
  periodIncome,
  periodExpense,
  incomeCount,
  expenseCount,
  selectedMonth,
  onOpenAdjustBalance,
}: SummaryCardsProps) {
  const netCashflow = periodIncome - periodExpense;
  const periodLabel = selectedMonth === 'all' ? 'All Time' : formatMonthLabel(selectedMonth);
  const savingsRate =
    periodIncome > 0 ? Math.round(((periodIncome - periodExpense) / periodIncome) * 100) : null;

  return (
    <section aria-label="Financial summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Current Balance */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800/90 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400 truncate">
              Current Balance
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenAdjustBalance}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Adjust</span>
          </button>
        </div>

        <div>
          <p
            className={`text-2xl sm:text-[26px] font-bold tracking-tight font-mono-num tabular-nums ${
              currentBalance >= 0
                ? 'text-slate-900 dark:text-slate-50'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatBDT(currentBalance)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num tabular-nums">
            Starting {formatBDT(initialBalance)}
          </p>
        </div>
      </div>

      {/* 2. Selected Month Income */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400 truncate">
              Income
            </span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {periodLabel}
          </span>
        </div>

        <div>
          <p className="text-2xl sm:text-[26px] font-bold tracking-tight text-emerald-600 dark:text-emerald-400 font-mono-num tabular-nums">
            {formatBDT(periodIncome)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {incomeCount} {incomeCount === 1 ? 'entry' : 'entries'}
          </p>
        </div>
      </div>

      {/* 3. Selected Month Expense */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400 truncate">
              Expense
            </span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {periodLabel}
          </span>
        </div>

        <div>
          <p className="text-2xl sm:text-[26px] font-bold tracking-tight text-rose-600 dark:text-rose-400 font-mono-num tabular-nums">
            {formatBDT(periodExpense)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {expenseCount} {expenseCount === 1 ? 'entry' : 'entries'}
          </p>
        </div>
      </div>

      {/* 4. Net Cashflow */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                netCashflow >= 0
                  ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              }`}
            >
              {netCashflow >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
            </div>
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400 truncate">
              Net Cashflow
            </span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {periodLabel}
          </span>
        </div>

        <div>
          <p
            className={`text-2xl sm:text-[26px] font-bold tracking-tight font-mono-num tabular-nums ${
              netCashflow >= 0
                ? 'text-slate-900 dark:text-slate-50'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatBDT(netCashflow, { showSign: true })}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {savingsRate !== null
              ? savingsRate >= 0
                ? `${savingsRate}% of income saved`
                : `Exceeded income by ${Math.abs(savingsRate)}%`
              : netCashflow < 0
              ? 'Net outflow'
              : 'No income recorded'}
          </p>
        </div>
      </div>
    </section>
  );
}
