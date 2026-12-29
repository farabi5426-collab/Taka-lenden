import {
  Utensils,
  Bus,
  Smartphone,
  ShoppingBag,
  HeartPulse,
  GraduationCap,
  MoreHorizontal,
  Briefcase,
  Users,
  Store,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryConfig, TransactionType } from '../types';

export const EXPENSE_CATEGORIES: CategoryConfig[] = [
  { id: 'Food & Tea', label: 'Food & Tea', color: '#10B981', type: 'expense' },
  { id: 'Transport', label: 'Transport', color: '#3B82F6', type: 'expense' },
  { id: 'Bills & Mobile Data', label: 'Bills & Mobile Data', color: '#F59E0B', type: 'expense' },
  { id: 'Shopping', label: 'Shopping', color: '#8B5CF6', type: 'expense' },
  { id: 'Health', label: 'Health', color: '#EF4444', type: 'expense' },
  { id: 'Education', label: 'Education', color: '#06B6D4', type: 'expense' },
  { id: 'Other', label: 'Other', color: '#64748B', type: 'expense' },
];

export const INCOME_CATEGORIES: CategoryConfig[] = [
  { id: 'Freelance/Client', label: 'Freelance/Client', color: '#10B981', type: 'income' },
  { id: 'Family/Allowance', label: 'Family/Allowance', color: '#0EA5E9', type: 'income' },
  { id: 'Business', label: 'Business', color: '#6366F1', type: 'income' },
  { id: 'Other', label: 'Other', color: '#64748B', type: 'income' },
];

export const ALL_CATEGORIES: CategoryConfig[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES.filter((c) => c.id !== 'Other'),
];

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  'Food & Tea': Utensils,
  Transport: Bus,
  'Bills & Mobile Data': Smartphone,
  Shopping: ShoppingBag,
  Health: HeartPulse,
  Education: GraduationCap,
  'Freelance/Client': Briefcase,
  'Family/Allowance': Users,
  Business: Store,
  Other: MoreHorizontal,
};

const CATEGORY_COLOR_MAP: Record<string, string> = {
  'Food & Tea': '#10B981',
  Transport: '#3B82F6',
  'Bills & Mobile Data': '#F59E0B',
  Shopping: '#8B5CF6',
  Health: '#EF4444',
  Education: '#06B6D4',
  'Freelance/Client': '#10B981',
  'Family/Allowance': '#0EA5E9',
  Business: '#6366F1',
  Other: '#64748B',
};

export function getCategoryIcon(category: string): LucideIcon {
  return CATEGORY_ICON_MAP[category] || Wallet;
}

export function getCategoryColor(category: string): string {
  return CATEGORY_COLOR_MAP[category] || '#64748B';
}

export function getCategoriesByType(type: TransactionType): CategoryConfig[] {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}
