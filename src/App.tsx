import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  Calendar,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  createFirestoreTransaction,
  deleteFirestoreTransaction,
  isFirebaseConfigured,
  logoutFirebase,
  saveUserInitialBalance,
  subscribeToAuth,
  subscribeToTransactions,
  subscribeToUserBalance,
  updateFirestoreTransaction,
} from './firebase.js';
import type { ActiveView, Transaction, TransactionType } from './types';
import {
  formatMonthLabel,
  getCurrentMonthKey,
  getRecentMonthKeys,
} from './utils/format';
import {
  loadDemoState,
  resetDemoState,
  saveDemoState,
} from './utils/demoData';
import { AuthScreen } from './components/AuthScreen';
import { SummaryCards } from './components/SummaryCards';
import { ChartsSection } from './components/ChartsSection';
import { TransactionList } from './components/TransactionList';
import { TransactionModal } from './components/TransactionModal';
import { AdjustBalanceModal } from './components/AdjustBalanceModal';

const THEME_STORAGE_KEY = 'takaledger_theme';

export default function App() {
  // Theme state (Dark mode default)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
    } catch {
      // ignore
    }
    return true;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [showDemoLogin, setShowDemoLogin] = useState<boolean>(false);

  // Financial state
  const [initialBalance, setInitialBalance] = useState<number>(() =>
    isFirebaseConfigured ? 0 : loadDemoState().initialBalance
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    isFirebaseConfigured ? [] : loadDemoState().transactions
  );
  const [syncError, setSyncError] = useState<string>('');

  // UI Navigation & Filters
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey);

  // Modals
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [isBalanceModalOpen, setIsBalanceModalOpen] = useState(false);

  // Subscribe to Firebase Auth when configured
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return;
    }
    const unsub = subscribeToAuth((firebaseUser: User | null) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  // Subscribe to Firestore real-time snapshots when authenticated
  useEffect(() => {
    if (!isFirebaseConfigured || !user) return;

    setSyncError('');
    const unsubBalance = subscribeToUserBalance(
      user.uid,
      (bal: number) => setInitialBalance(bal),
      (err: Error) => setSyncError(err.message)
    );

    const unsubTx = subscribeToTransactions(
      user.uid,
      (list: Transaction[]) => setTransactions(list),
      (err: Error) => setSyncError(err.message)
    );

    return () => {
      unsubBalance();
      unsubTx();
    };
  }, [user]);

  // Keyboard shortcut 'n' for quick add
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTxModalOpen || isBalanceModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setEditingTx(null);
        setIsTxModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTxModalOpen, isBalanceModalOpen]);

  // Persist Demo Mode changes to localStorage
  const commitDemoUpdate = useCallback(
    (nextInitial: number, nextTransactions: Transaction[]) => {
      setInitialBalance(nextInitial);
      setTransactions(nextTransactions);
      saveDemoState({
        initialBalance: nextInitial,
        transactions: nextTransactions,
      });
    },
    []
  );

  // CRUD Handlers
  const handleSaveTransaction = async (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: string;
    note: string;
    date: string;
  }) => {
    if (isFirebaseConfigured && user) {
      if (data.id) {
        await updateFirestoreTransaction(user.uid, data.id, data);
      } else {
        await createFirestoreTransaction(user.uid, {
          ...data,
          createdAt: Date.now(),
        });
      }
      return;
    }

    // Demo Mode (localStorage)
    let updatedList: Transaction[];
    if (data.id) {
      updatedList = transactions.map((tx) =>
        tx.id === data.id
          ? {
              ...tx,
              type: data.type,
              amount: data.amount,
              category: data.category,
              note: data.note,
              date: data.date,
            }
          : tx
      );
    } else {
      const newTx: Transaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: data.type,
        amount: data.amount,
        category: data.category,
        note: data.note,
        date: data.date,
        createdAt: Date.now(),
      };
      updatedList = [newTx, ...transactions];
    }

    updatedList.sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    commitDemoUpdate(initialBalance, updatedList);
  };

  const handleDeleteTransaction = async (txId: string) => {
    if (isFirebaseConfigured && user) {
      await deleteFirestoreTransaction(user.uid, txId);
      return;
    }
    const updatedList = transactions.filter((tx) => tx.id !== txId);
    commitDemoUpdate(initialBalance, updatedList);
  };

  const handleSaveInitialBalance = async (nextInitial: number) => {
    if (isFirebaseConfigured && user) {
      await saveUserInitialBalance(user.uid, nextInitial);
      return;
    }
    commitDemoUpdate(nextInitial, transactions);
  };

  const handleResetDemo = () => {
    const fresh = resetDemoState();
    setInitialBalance(fresh.initialBalance);
    setTransactions(fresh.transactions);
    setSelectedMonth(getCurrentMonthKey());
  };

  const handleSignOut = async () => {
    if (isFirebaseConfigured) {
      await logoutFirebase();
    } else {
      setShowDemoLogin(true);
    }
  };

  // Month options combining recent 12 months + any months present in transactions
  const monthOptions = useMemo(() => {
    const keys = new Set<string>(getRecentMonthKeys(12));
    transactions.forEach((tx) => {
      if (tx.date && tx.date.length >= 7) {
        keys.add(tx.date.slice(0, 7));
      }
    });
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  // Global Balance Calculations
  const { totalIncomeAllTime, totalExpenseAllTime, currentBalance } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    transactions.forEach((tx) => {
      if (tx.type === 'income') inc += tx.amount;
      else exp += tx.amount;
    });
    return {
      totalIncomeAllTime: inc,
      totalExpenseAllTime: exp,
      currentBalance: initialBalance + inc - exp,
    };
  }, [transactions, initialBalance]);

  // Selected Month Filtered Calculations
  const periodTransactions = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter((tx) => tx.date.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  const { periodIncome, periodExpense, incomeCount, expenseCount } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    let incCount = 0;
    let expCount = 0;
    periodTransactions.forEach((tx) => {
      if (tx.type === 'income') {
        inc += tx.amount;
        incCount += 1;
      } else {
        exp += tx.amount;
        expCount += 1;
      }
    });
    return {
      periodIncome: inc,
      periodExpense: exp,
      incomeCount: incCount,
      expenseCount: expCount,
    };
  }, [periodTransactions]);

  // Show loading gate while Firebase checks auth state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Loading your ledger...
          </p>
        </div>
      </div>
    );
  }

  // Show login screen if Firebase is configured & user isn't logged in (or user toggled Demo login preview)
  if ((isFirebaseConfigured && !user) || (!isFirebaseConfigured && showDemoLogin)) {
    return (
      <AuthScreen
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onEnterDemo={() => setShowDemoLogin(false)}
      />
    );
  }

  const openAddModal = () => {
    setEditingTx(null);
    setIsTxModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setIsTxModalOpen(true);
  };

  const userDisplayLabel = isFirebaseConfigured
    ? user?.displayName || user?.email || 'Account'
    : 'Demo Account';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#121826] border-r border-slate-200 dark:border-slate-800/80 p-5 justify-between">
        <div className="space-y-7">
          {/* Brand Wordmark */}
          <div className="px-2 pt-1">
            <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              TakaLedger
            </span>
          </div>

          {/* Primary Action */}
          <button
            type="button"
            onClick={openAddModal}
            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>

          {/* Navigation */}
          <nav aria-label="Primary navigation" className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveView('overview')}
              className={`w-full h-10 px-3 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer ${
                activeView === 'overview'
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('analytics')}
              className={`w-full h-10 px-3 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer ${
                activeView === 'analytics'
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>Analytics</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('history')}
              className={`w-full h-10 px-3 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer ${
                activeView === 'history'
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <ListOrdered className="w-4 h-4 shrink-0" />
              <span>Transactions</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="w-full h-10 px-3 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
            {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          {!isFirebaseConfigured && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="w-full h-10 px-3 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>Reset Demo Data</span>
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {userDisplayLabel}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              title={isFirebaseConfigured ? 'Sign out' : 'Preview login screen'}
              aria-label={isFirebaseConfigured ? 'Sign out' : 'Preview login screen'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          TakaLedger
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Select month"
            className="h-9 px-2.5 rounded-lg bg-slate-100 dark:bg-[#182032] text-xs font-medium text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
          >
            <option value="all">All Time</option>
            {monthOptions.map((key) => (
              <option key={key} value={key}>
                {formatMonthLabel(key)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            aria-label="Toggle theme"
            className="min-h-[40px] min-w-[40px] rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-10">
        {/* Subtle Demo Mode Banner */}
        {!isFirebaseConfigured && (
          <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300">
            <span>
              Demo Mode - Connect Firebase in <code className="font-mono">firebase.js</code>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetDemo}
                className="font-medium hover:underline cursor-pointer lg:hidden"
              >
                Reset Demo
              </button>
              <button
                type="button"
                onClick={() => setShowDemoLogin(true)}
                className="font-medium hover:underline cursor-pointer"
              >
                Login Screen
              </button>
            </div>
          </div>
        )}

        {/* Firestore Sync Error Banner (only if real error occurs) */}
        {syncError && (
          <div className="bg-rose-500/10 border-b border-rose-500/20 px-4 sm:px-6 lg:px-8 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            Sync error: {syncError}
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
          {/* Desktop Top Workspace Bar */}
          <div className="hidden lg:flex items-center justify-between gap-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {activeView === 'overview'
                  ? 'Financial Overview'
                  : activeView === 'analytics'
                  ? 'Spending Analytics'
                  : 'Transaction History'}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Track daily expenses, income, and wallet balance in Bangladeshi Taka (৳).
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="relative flex items-center">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  aria-label="Filter by month"
                  className="h-10 pl-9 pr-4 rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-emerald-500/60 cursor-pointer"
                >
                  <option value="all">All Time</option>
                  {monthOptions.map((key) => (
                    <option key={key} value={key}>
                      {formatMonthLabel(key)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Summary Cards (always visible at top) */}
          <SummaryCards
            currentBalance={currentBalance}
            initialBalance={initialBalance}
            periodIncome={periodIncome}
            periodExpense={periodExpense}
            incomeCount={incomeCount}
            expenseCount={expenseCount}
            selectedMonth={selectedMonth}
            onOpenAdjustBalance={() => setIsBalanceModalOpen(true)}
          />

          {/* Charts Section */}
          {(activeView === 'overview' || activeView === 'analytics') && (
            <div className={activeView === 'overview' ? 'hidden sm:block' : 'block'}>
              <ChartsSection
                allTransactions={transactions}
                periodTransactions={periodTransactions}
                selectedMonth={selectedMonth}
                isDark={isDark}
              />
            </div>
          )}

          {/* Mobile Overview Quick Charts Prompt / Compact Switch */}
          {activeView === 'overview' && (
            <div className="sm:hidden flex items-center justify-between bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800/80 rounded-2xl px-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Interactive Charts
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Monthly comparison, category donut & daily trend
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('analytics')}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Charts
              </button>
            </div>
          )}

          {/* Transaction History */}
          {(activeView === 'overview' || activeView === 'history') && (
            <TransactionList
              transactions={periodTransactions}
              selectedMonth={selectedMonth}
              onEdit={openEditModal}
              onDelete={handleDeleteTransaction}
              onOpenAdd={openAddModal}
            />
          )}
        </div>
      </main>

      {/* Mobile Floating Action Button (Quick Add < 5s) */}
      <button
        type="button"
        onClick={openAddModal}
        aria-label="Add transaction"
        className="lg:hidden fixed right-4 bottom-20 z-40 h-13 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-sm shadow-lg shadow-emerald-950/30 flex items-center gap-2 transition-transform cursor-pointer"
      >
        <Plus className="w-5 h-5" />
        <span>Add</span>
      </button>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#121826]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-3 items-center"
      >
        <button
          type="button"
          onClick={() => setActiveView('overview')}
          className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
            activeView === 'overview'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Overview</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('analytics')}
          className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
            activeView === 'analytics'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span>Analytics</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('history')}
          className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
            activeView === 'history'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <ListOrdered className="w-5 h-5" />
          <span>History</span>
        </button>
      </nav>

      {/* Quick Add / Edit Transaction Modal */}
      <TransactionModal
        isOpen={isTxModalOpen}
        editingTransaction={editingTx}
        onClose={() => {
          setIsTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      {/* Adjust Balance Modal */}
      <AdjustBalanceModal
        isOpen={isBalanceModalOpen}
        initialBalance={initialBalance}
        totalIncome={totalIncomeAllTime}
        totalExpense={totalExpenseAllTime}
        onClose={() => setIsBalanceModalOpen(false)}
        onSaveInitialBalance={handleSaveInitialBalance}
      />
    </div>
  );
}
