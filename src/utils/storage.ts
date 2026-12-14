import {
  BudgetSettings,
  CurrencyCode,
  CurrencyMeta,
  Expense,
  ExpenseCategory,
  PaymentMethod,
} from '../types/expense';

export const CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Groceries',
  'Transport',
  'Bills & Utilities',
  'Shopping',
  'Health',
  'Entertainment',
  'Education',
  'Other',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'Card',
  'Mobile Wallet',
  'Bank Transfer',
];

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  PKR: { code: 'PKR', symbol: 'Rs', label: 'PKR (Rs)', decimals: 0 },
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', decimals: 2 },
  INR: { code: 'INR', symbol: '₹', label: 'INR (₹)', decimals: 0 },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', decimals: 2 },
  AED: { code: 'AED', symbol: 'AED', label: 'AED', decimals: 2 },
  SAR: { code: 'SAR', symbol: 'SAR', label: 'SAR', decimals: 2 },
};

export const CATEGORY_BAR_COLORS: Record<ExpenseCategory, string> = {
  'Food & Dining': '#0F766E',
  Groceries: '#0284C7',
  Transport: '#4F46E5',
  'Bills & Utilities': '#D97706',
  Shopping: '#9333EA',
  Health: '#DC2626',
  Entertainment: '#DB2777',
  Education: '#059669',
  Other: '#64748B',
};

const EXPENSES_STORAGE_KEY = 'rozana_expenses_v1';
const SETTINGS_STORAGE_KEY = 'rozana_settings_v1';

export const DEFAULT_SETTINGS: BudgetSettings = {
  currency: 'PKR',
  monthlyLimit: 60000,
  dailyTarget: 2000,
  categoryLimits: {
    'Food & Dining': 15000,
    Groceries: 15000,
    Transport: 8000,
    'Bills & Utilities': 12000,
    Shopping: 5000,
  },
};

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

export function offsetDateString(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCurrency(amount: number, currencyCode: CurrencyCode): string {
  const meta = CURRENCIES[currencyCode] ?? CURRENCIES.PKR;
  const formattedNumber = amount.toLocaleString('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  });
  if (meta.symbol.length > 1) {
    return `${meta.symbol} ${formattedNumber}`;
  }
  return `${meta.symbol}${formattedNumber}`;
}

export function formatDisplayDate(dateStr: string): string {
  const today = getTodayDateString();
  const yesterday = offsetDateString(1);
  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';

  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDisplayTime(timeStr: string): string {
  if (!timeStr || !timeStr.includes(':')) return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function loadExpenses(): Expense[] {
  try {
    const raw = localStorage.getItem(EXPENSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExpenses(expenses: Expense[]): void {
  try {
    localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    // Storage quota exceeded or unavailable
  }
}

export function loadSettings(): BudgetSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      categoryLimits: {
        ...DEFAULT_SETTINGS.categoryLimits,
        ...(parsed.categoryLimits || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: BudgetSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage quota exceeded or unavailable
  }
}

export function exportExpensesToCsv(expenses: Expense[], currency: CurrencyCode): void {
  const headers = ['Date', 'Time', 'Title', 'Category', 'Payment Method', `Amount (${currency})`, 'Note'];
  const escapeCell = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = expenses.map((e) => [
    escapeCell(e.date),
    escapeCell(e.time),
    escapeCell(e.title),
    escapeCell(e.category),
    escapeCell(e.paymentMethod),
    escapeCell(e.amount),
    escapeCell(e.note),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `rozana-expenses-${getTodayDateString()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateSampleExpenses(currency: CurrencyCode): Expense[] {
  const multiplier = currency === 'USD' || currency === 'EUR' || currency === 'GBP' ? 0.015 : 1;
  const scale = (pkrAmount: number) => {
    const val = pkrAmount * multiplier;
    return multiplier < 1 ? Number(val.toFixed(2)) : Math.round(val);
  };

  const entries: Array<{
    daysAgo: number;
    time: string;
    title: string;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    pkr: number;
    note?: string;
  }> = [
    { daysAgo: 0, time: '09:15', title: 'Chai & Paratha Breakfast', category: 'Food & Dining', paymentMethod: 'Cash', pkr: 380 },
    { daysAgo: 0, time: '13:40', title: 'Ride-hailing Commute', category: 'Transport', paymentMethod: 'Mobile Wallet', pkr: 640 },
    { daysAgo: 0, time: '18:20', title: 'Fresh Fruit & Milk', category: 'Groceries', paymentMethod: 'Cash', pkr: 1150, note: 'Weekly fruit basket' },
    { daysAgo: 1, time: '11:05', title: 'Monthly Internet Fiber Bill', category: 'Bills & Utilities', paymentMethod: 'Bank Transfer', pkr: 4200 },
    { daysAgo: 1, time: '14:30', title: 'Lunch Bowl & Cold Coffee', category: 'Food & Dining', paymentMethod: 'Card', pkr: 1450 },
    { daysAgo: 2, time: '17:45', title: 'Pharmacy Prescription', category: 'Health', paymentMethod: 'Card', pkr: 1850 },
    { daysAgo: 2, time: '20:10', title: 'Supermarket Pantry Restock', category: 'Groceries', paymentMethod: 'Card', pkr: 5400 },
    { daysAgo: 3, time: '10:00', title: 'Fuel Tank Refill', category: 'Transport', paymentMethod: 'Card', pkr: 3500 },
    { daysAgo: 4, time: '19:30', title: 'Family Dinner Takeout', category: 'Food & Dining', paymentMethod: 'Mobile Wallet', pkr: 3100 },
    { daysAgo: 5, time: '15:15', title: 'Cotton Basic Tees', category: 'Shopping', paymentMethod: 'Card', pkr: 2800 },
    { daysAgo: 6, time: '21:00', title: 'Cinema Tickets', category: 'Entertainment', paymentMethod: 'Mobile Wallet', pkr: 1800 },
    { daysAgo: 7, time: '12:15', title: 'Online Course Subscription', category: 'Education', paymentMethod: 'Card', pkr: 2400 },
    { daysAgo: 9, time: '16:40', title: 'Electricity Bill', category: 'Bills & Utilities', paymentMethod: 'Bank Transfer', pkr: 6800 },
    { daysAgo: 11, time: '13:10', title: 'Coffee with Colleague', category: 'Food & Dining', paymentMethod: 'Cash', pkr: 950 },
  ];

  const now = Date.now();
  return entries.map((item, idx) => ({
    id: `sample-${now}-${idx}`,
    title: item.title,
    amount: scale(item.pkr),
    category: item.category,
    paymentMethod: item.paymentMethod,
    date: offsetDateString(item.daysAgo),
    time: item.time,
    note: item.note,
    createdAt: now - idx * 60000,
  }));
}
