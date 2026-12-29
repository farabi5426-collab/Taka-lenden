import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import type { Transaction } from '../types';
import { getCategoryColor } from '../constants/categories';
import {
  formatBDT,
  formatCompactAxisBDT,
  formatMonthLabel,
  formatShortMonthLabel,
  getRecentMonthKeys,
} from '../utils/format';

interface ChartsSectionProps {
  allTransactions: Transaction[];
  periodTransactions: Transaction[];
  selectedMonth: string;
  isDark: boolean;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, unknown>;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  labelFormatter?: (label: string) => string;
}

function CustomBDTTooltip({ active, payload, label, labelFormatter }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const heading = labelFormatter && label ? labelFormatter(label) : label;

  return (
    <div className="bg-white dark:bg-[#182032] border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-lg text-xs">
      {heading && (
        <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
          {heading}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || '#10B981' }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono-num tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {formatBDT(Number(entry.value) || 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartsSection({
  allTransactions,
  periodTransactions,
  selectedMonth,
  isDark,
}: ChartsSectionProps) {
  const [monthRange, setMonthRange] = useState<6 | 12>(6);

  const axisTextColor = isDark ? '#94A3B8' : '#64748B';
  const gridStrokeColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.07)';

  // 1. Monthly Overview (Bar Chart: Income vs Expense across last 6 or 12 months)
  const monthlyData = useMemo(() => {
    const keys = getRecentMonthKeys(monthRange).reverse();
    const map = new Map<string, { income: number; expense: number }>();
    keys.forEach((k) => map.set(k, { income: 0, expense: 0 }));

    allTransactions.forEach((tx) => {
      const monthKey = tx.date.slice(0, 7);
      const bucket = map.get(monthKey);
      if (bucket) {
        if (tx.type === 'income') bucket.income += tx.amount;
        else bucket.expense += tx.amount;
      }
    });

    return keys.map((key) => {
      const bucket = map.get(key) || { income: 0, expense: 0 };
      return {
        monthKey: key,
        label: formatShortMonthLabel(key),
        Income: bucket.income,
        Expense: bucket.expense,
      };
    });
  }, [allTransactions, monthRange]);

  // 2. Expense Breakdown (Donut Chart for selected month)
  const categoryBreakdown = useMemo(() => {
    const expenses = periodTransactions.filter((t) => t.type === 'expense');
    const total = expenses.reduce((sum, t) => sum + t.amount, 0);
    const byCategory = new Map<string, number>();

    expenses.forEach((tx) => {
      byCategory.set(tx.category, (byCategory.get(tx.category) || 0) + tx.amount);
    });

    const items = Array.from(byCategory.entries())
      .map(([name, value]) => ({
        name,
        value,
        percent: total > 0 ? Math.round((value / total) * 100) : 0,
        color: getCategoryColor(name),
      }))
      .sort((a, b) => b.value - a.value);

    return { items, total };
  }, [periodTransactions]);

  // 3. Daily Spending Trend (Area Chart for selected month, or monthly trend for All Time)
  const dailyTrendData = useMemo(() => {
    const expenses = periodTransactions.filter((t) => t.type === 'expense');

    if (selectedMonth === 'all') {
      const monthMap = new Map<string, number>();
      expenses.forEach((tx) => {
        const mKey = tx.date.slice(0, 7);
        monthMap.set(mKey, (monthMap.get(mKey) || 0) + tx.amount);
      });
      return Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([mKey, amount]) => ({
          key: mKey,
          label: formatShortMonthLabel(mKey),
          fullLabel: formatMonthLabel(mKey),
          Spent: amount,
        }));
    }

    const [yearStr, monthStr] = selectedMonth.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const daysInMonth = year && month ? new Date(year, month, 0).getDate() : 30;

    const dailyMap = new Map<number, number>();
    for (let d = 1; d <= daysInMonth; d += 1) {
      dailyMap.set(d, 0);
    }

    expenses.forEach((tx) => {
      const dayNum = Number(tx.date.slice(8, 10));
      if (dailyMap.has(dayNum)) {
        dailyMap.set(dayNum, (dailyMap.get(dayNum) || 0) + tx.amount);
      }
    });

    const shortMonth = formatShortMonthLabel(selectedMonth);
    return Array.from(dailyMap.entries()).map(([day, amount]) => ({
      key: String(day),
      label: String(day),
      fullLabel: `${shortMonth} ${day}, ${year}`,
      Spent: amount,
    }));
  }, [periodTransactions, selectedMonth]);

  const hasDailyExpenses = dailyTrendData.some((d) => d.Spent > 0);
  const periodLabel = selectedMonth === 'all' ? 'All Time' : formatMonthLabel(selectedMonth);

  return (
    <section aria-label="Financial analytics" className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Monthly Overview Bar Chart */}
        <div className="lg:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Monthly Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Income vs. Expense across the last {monthRange} months
              </p>
            </div>
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setMonthRange(6)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  monthRange === 6
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                6M
              </button>
              <button
                type="button"
                onClick={() => setMonthRange(12)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  monthRange === 12
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                12M
              </button>
            </div>
          </div>

          <div className="h-[250px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStrokeColor} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTextColor, fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTextColor, fontSize: 11 }}
                  tickFormatter={formatCompactAxisBDT}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(148,163,184,0.06)' : 'rgba(15,23,42,0.04)' }}
                  content={
                    <CustomBDTTooltip
                      labelFormatter={(lbl) => {
                        const match = monthlyData.find((m) => m.label === lbl);
                        return match ? formatMonthLabel(match.monthKey) : lbl;
                      }}
                    />
                  }
                />
                <Bar dataKey="Income" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Expense" fill="#F43F5E" radius={[5, 5, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center gap-5 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              <span>Income</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              <span>Expense</span>
            </span>
          </div>
        </div>

        {/* Expense Breakdown Donut Chart */}
        <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Expense Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Category distribution · {periodLabel}
            </p>
          </div>

          {categoryBreakdown.items.length === 0 ? (
            <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center px-4">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No expenses for {periodLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Log an expense to see category percentages here.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
              <div className="relative w-full sm:w-44 lg:w-full xl:w-44 h-[190px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown.items}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={78}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryBreakdown.items.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const item = payload[0].payload as (typeof categoryBreakdown.items)[number];
                        return (
                          <div className="bg-white dark:bg-[#182032] border border-slate-200 dark:border-slate-700/80 rounded-xl px-3 py-2 shadow-lg text-xs">
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {item.name}
                            </p>
                            <p className="mt-0.5 font-mono-num tabular-nums text-slate-600 dark:text-slate-300">
                              {formatBDT(item.value)} ({item.percent}%)
                            </p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Total</span>
                  <span className="text-sm font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCompactAxisBDT(categoryBreakdown.total)}
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2.5 max-h-[210px] overflow-y-auto pr-1">
                {categoryBreakdown.items.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-slate-700 dark:text-slate-300 truncate">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 font-mono-num tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">{item.percent}%</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {formatBDT(item.value)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Daily Spending Trend Area Chart */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {selectedMonth === 'all' ? 'Monthly Spending Trend' : 'Daily Spending Trend'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {selectedMonth === 'all'
                ? 'Expense trajectory across recorded months'
                : `Day-by-day spending fluctuation · ${periodLabel}`}
            </p>
          </div>
          {hasDailyExpenses && (
            <span className="text-xs font-mono-num tabular-nums text-slate-500 dark:text-slate-400">
              Total spent: {formatBDT(categoryBreakdown.total)}
            </span>
          )}
        </div>

        {!hasDailyExpenses ? (
          <div className="h-[200px] flex flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No spending activity in {periodLabel}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Your daily spending curve will appear as soon as you add an expense.
            </p>
          </div>
        ) : (
          <div className="h-[210px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrendData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendingAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={isDark ? 0.35 : 0.25} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStrokeColor} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTextColor, fontSize: 11 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisTextColor, fontSize: 11 }}
                  tickFormatter={formatCompactAxisBDT}
                />
                <Tooltip
                  content={
                    <CustomBDTTooltip
                      labelFormatter={(lbl) => {
                        const match = dailyTrendData.find((d) => d.label === lbl);
                        return match ? match.fullLabel : lbl;
                      }}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="Spent"
                  stroke="#0EA5E9"
                  strokeWidth={2}
                  fill="url(#spendingAreaGrad)"
                  activeDot={{ r: 4, fill: '#0EA5E9', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
