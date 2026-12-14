export type ExpenseCategory =
  | 'Food & Dining'
  | 'Groceries'
  | 'Transport'
  | 'Bills & Utilities'
  | 'Shopping'
  | 'Health'
  | 'Entertainment'
  | 'Education'
  | 'Other';

export type PaymentMethod = 'Cash' | 'Card' | 'Bank Transfer' | 'Mobile Wallet';

export type CurrencyCode = 'PKR' | 'USD' | 'INR' | 'EUR' | 'GBP' | 'AED' | 'SAR';

export type ViewMode = 'overview' | 'transactions' | 'analytics' | 'budgets';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  note?: string;
  createdAt: number;
}

export interface BudgetSettings {
  currency: CurrencyCode;
  monthlyLimit: number;
  dailyTarget: number;
  categoryLimits: Partial<Record<ExpenseCategory, number>>;
}

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
}
