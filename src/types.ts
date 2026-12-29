export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export type ActiveView = 'overview' | 'analytics' | 'history';

export type TypeFilter = 'all' | 'income' | 'expense';

export interface CategoryConfig {
  id: string;
  label: string;
  color: string;
  type: TransactionType;
}
