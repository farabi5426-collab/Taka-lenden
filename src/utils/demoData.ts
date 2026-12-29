import type { Transaction } from '../types';

const DEMO_STORAGE_KEY = 'takaledger_demo_data_v1';

interface DemoStorageState {
  initialBalance: number;
  transactions: Transaction[];
}

function shiftDate(baseDate: Date, monthsAgo: number, day: number): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - monthsAgo, 1);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const clampedDay = Math.min(day, maxDay);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(clampedDay).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function buildInitialDemoState(): DemoStorageState {
  const now = new Date();
  const currentDay = now.getDate();

  const raw: Array<Omit<Transaction, 'id' | 'createdAt'>> = [
    // Current month (Month 0)
    { type: 'income', amount: 35000, category: 'Freelance/Client', note: 'UI design milestone', date: shiftDate(now, 0, Math.min(2, currentDay)) },
    { type: 'income', amount: 12000, category: 'Family/Allowance', note: 'Monthly support', date: shiftDate(now, 0, Math.min(5, currentDay)) },
    { type: 'expense', amount: 180, category: 'Food & Tea', note: 'Cha & snacks with friends', date: shiftDate(now, 0, currentDay) },
    { type: 'expense', amount: 420, category: 'Transport', note: 'CNG & metro pass top-up', date: shiftDate(now, 0, currentDay) },
    { type: 'expense', amount: 1250, category: 'Bills & Mobile Data', note: 'Grameenphone data & Wi-Fi', date: shiftDate(now, 0, Math.max(1, currentDay - 1)) },
    { type: 'expense', amount: 650, category: 'Food & Tea', note: 'Lunch & cold coffee', date: shiftDate(now, 0, Math.max(1, currentDay - 2)) },
    { type: 'expense', amount: 3200, category: 'Shopping', note: 'Winter hoodie & socks', date: shiftDate(now, 0, Math.max(1, currentDay - 4)) },
    { type: 'expense', amount: 950, category: 'Health', note: 'Pharmacy & vitamins', date: shiftDate(now, 0, Math.max(1, currentDay - 6)) },
    { type: 'expense', amount: 1800, category: 'Education', note: 'Online course renewal', date: shiftDate(now, 0, Math.max(1, currentDay - 8)) },
    { type: 'expense', amount: 1450, category: 'Food & Tea', note: 'Weekly groceries & fruits', date: shiftDate(now, 0, Math.max(1, currentDay - 10)) },
    { type: 'income', amount: 8500, category: 'Business', note: 'Logo & brand kit delivery', date: shiftDate(now, 0, Math.max(1, currentDay - 11)) },
    { type: 'expense', amount: 520, category: 'Transport', note: 'Uber & rickshaw rides', date: shiftDate(now, 0, Math.max(1, currentDay - 13)) },
    { type: 'expense', amount: 2400, category: 'Bills & Mobile Data', note: 'DESCO electricity bill', date: shiftDate(now, 0, Math.max(1, currentDay - 15)) },

    // 1 month ago
    { type: 'income', amount: 42000, category: 'Freelance/Client', note: 'Web app sprint payment', date: shiftDate(now, 1, 4) },
    { type: 'income', amount: 10000, category: 'Family/Allowance', note: 'Monthly allowance', date: shiftDate(now, 1, 7) },
    { type: 'expense', amount: 8200, category: 'Food & Tea', note: 'Groceries & dining out', date: shiftDate(now, 1, 10) },
    { type: 'expense', amount: 3400, category: 'Bills & Mobile Data', note: 'Internet & utilities', date: shiftDate(now, 1, 14) },
    { type: 'expense', amount: 2800, category: 'Transport', note: 'Commute & intercity bus', date: shiftDate(now, 1, 18) },
    { type: 'expense', amount: 5500, category: 'Shopping', note: 'Desk lamp & accessories', date: shiftDate(now, 1, 22) },

    // 2 months ago
    { type: 'income', amount: 38000, category: 'Freelance/Client', note: 'Frontend retainer', date: shiftDate(now, 2, 3) },
    { type: 'income', amount: 9500, category: 'Business', note: 'Template sales', date: shiftDate(now, 2, 16) },
    { type: 'expense', amount: 7400, category: 'Food & Tea', note: 'Meals & tea stalls', date: shiftDate(now, 2, 9) },
    { type: 'expense', amount: 3100, category: 'Bills & Mobile Data', note: 'Mobile & fiber bill', date: shiftDate(now, 2, 15) },
    { type: 'expense', amount: 4200, category: 'Education', note: 'Books & workshop', date: shiftDate(now, 2, 20) },
    { type: 'expense', amount: 2100, category: 'Health', note: 'Dental checkup', date: shiftDate(now, 2, 25) },

    // 3 months ago
    { type: 'income', amount: 31000, category: 'Freelance/Client', note: 'Landing page build', date: shiftDate(now, 3, 5) },
    { type: 'income', amount: 12000, category: 'Family/Allowance', note: 'Family transfer', date: shiftDate(now, 3, 8) },
    { type: 'expense', amount: 6900, category: 'Food & Tea', note: 'Monthly food & groceries', date: shiftDate(now, 3, 12) },
    { type: 'expense', amount: 3600, category: 'Bills & Mobile Data', note: 'Electricity & mobile', date: shiftDate(now, 3, 16) },
    { type: 'expense', amount: 4800, category: 'Shopping', note: 'Running shoes', date: shiftDate(now, 3, 21) },

    // 4 months ago
    { type: 'income', amount: 46000, category: 'Freelance/Client', note: 'SaaS dashboard redesign', date: shiftDate(now, 4, 6) },
    { type: 'expense', amount: 8500, category: 'Food & Tea', note: 'Food & coffee', date: shiftDate(now, 4, 11) },
    { type: 'expense', amount: 3200, category: 'Transport', note: 'Daily rides', date: shiftDate(now, 4, 17) },
    { type: 'expense', amount: 2900, category: 'Bills & Mobile Data', note: 'Utilities & data', date: shiftDate(now, 4, 24) },

    // 5 months ago
    { type: 'income', amount: 29000, category: 'Business', note: 'Consulting project', date: shiftDate(now, 5, 4) },
    { type: 'income', amount: 10000, category: 'Family/Allowance', note: 'Monthly allowance', date: shiftDate(now, 5, 9) },
    { type: 'expense', amount: 6200, category: 'Food & Tea', note: 'Groceries & cha', date: shiftDate(now, 5, 13) },
    { type: 'expense', amount: 3300, category: 'Bills & Mobile Data', note: 'Internet & phone', date: shiftDate(now, 5, 19) },
    { type: 'expense', amount: 1900, category: 'Other', note: 'Home supplies', date: shiftDate(now, 5, 23) },
  ];

  const baseTs = Date.now();
  const transactions: Transaction[] = raw
    .map((item, idx) => ({
      ...item,
      id: `demo_${idx + 1}`,
      createdAt: baseTs - idx * 60000,
    }))
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt - a.createdAt;
    });

  return {
    initialBalance: 18500,
    transactions,
  };
}

export function loadDemoState(): DemoStorageState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoStorageState;
      if (
        typeof parsed.initialBalance === 'number' &&
        Array.isArray(parsed.transactions)
      ) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted localStorage and fall back to fresh seed
  }
  const seeded = buildInitialDemoState();
  saveDemoState(seeded);
  return seeded;
}

export function saveDemoState(state: DemoStorageState): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function resetDemoState(): DemoStorageState {
  const seeded = buildInitialDemoState();
  saveDemoState(seeded);
  return seeded;
}
