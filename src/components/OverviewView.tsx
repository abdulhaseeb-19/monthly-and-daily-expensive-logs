import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  BudgetSettings,
  Expense,
  ExpenseCategory,
  PaymentMethod,
  ViewMode,
} from '../types/expense';
import {
  CATEGORIES,
  CATEGORY_BAR_COLORS,
  CURRENCIES,
  PAYMENT_METHODS,
  formatCurrency,
  formatDisplayDate,
  formatDisplayTime,
  getCurrentTimeString,
  getTodayDateString,
  offsetDateString,
} from '../utils/storage';
import SpendingChart from './SpendingChart';

interface OverviewViewProps {
  expenses: Expense[];
  settings: BudgetSettings;
  onQuickAdd: (data: Omit<Expense, 'id' | 'createdAt'>) => void;
  onEdit: (expense: Expense) => void;
  onDeleteRequest: (expense: Expense) => void;
  onOpenAddModal: () => void;
  onLoadSample: () => void;
  onNavigate: (view: ViewMode) => void;
}

export default function OverviewView({
  expenses,
  settings,
  onQuickAdd,
  onEdit,
  onDeleteRequest,
  onOpenAddModal,
  onLoadSample,
  onNavigate,
}: OverviewViewProps) {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickCategory, setQuickCategory] = useState<ExpenseCategory>('Food & Dining');
  const [quickPayment, setQuickPayment] = useState<PaymentMethod>('Cash');
  const [quickError, setQuickError] = useState('');

  const today = getTodayDateString();
  const weekStart = offsetDateString(6);
  const currentMonthPrefix = today.slice(0, 7);

  const metrics = useMemo(() => {
    let todayTotal = 0;
    let todayCount = 0;
    let weekTotal = 0;
    let monthTotal = 0;
    let monthCount = 0;

    for (const exp of expenses) {
      if (exp.date === today) {
        todayTotal += exp.amount;
        todayCount += 1;
      }
      if (exp.date >= weekStart && exp.date <= today) {
        weekTotal += exp.amount;
      }
      if (exp.date.startsWith(currentMonthPrefix)) {
        monthTotal += exp.amount;
        monthCount += 1;
      }
    }

    const remaining = settings.monthlyLimit - monthTotal;
    const budgetRatio =
      settings.monthlyLimit > 0 ? monthTotal / settings.monthlyLimit : 0;

    let budgetStatus: 'On Track' | 'Near Limit' | 'Over Budget' = 'On Track';
    if (budgetRatio >= 1) {
      budgetStatus = 'Over Budget';
    } else if (budgetRatio >= 0.8) {
      budgetStatus = 'Near Limit';
    }

    return {
      todayTotal,
      todayCount,
      weekTotal,
      monthTotal,
      monthCount,
      remaining,
      budgetRatio,
      budgetStatus,
    };
  }, [expenses, today, weekStart, currentMonthPrefix, settings.monthlyLimit]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<ExpenseCategory, { total: number; count: number }>();
    for (const exp of expenses) {
      if (!exp.date.startsWith(currentMonthPrefix)) continue;
      const prev = map.get(exp.category) || { total: 0, count: 0 };
      map.set(exp.category, {
        total: prev.total + exp.amount,
        count: prev.count + 1,
      });
    }

    const totalMonth = Array.from(map.values()).reduce((s, v) => s + v.total, 0);
    return Array.from(map.entries())
      .map(([cat, data]) => ({
        category: cat,
        total: data.total,
        count: data.count,
        share: totalMonth > 0 ? (data.total / totalMonth) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [expenses, currentMonthPrefix]);

  const groupedRecentDays = useMemo(() => {
    const sorted = [...expenses].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      if (a.time !== b.time) return b.time.localeCompare(a.time);
      return b.createdAt - a.createdAt;
    });

    const recentSlice = sorted.slice(0, 18);
    const groups: Array<{ date: string; total: number; items: Expense[] }> = [];

    for (const item of recentSlice) {
      const last = groups[groups.length - 1];
      if (last && last.date === item.date) {
        last.items.push(item);
        last.total += item.amount;
      } else {
        groups.push({ date: item.date, total: item.amount, items: [item] });
      }
    }
    return groups;
  }, [expenses]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    const num = Number(quickAmount);
    if (!trimmed) {
      setQuickError('Enter a description.');
      return;
    }
    if (!quickAmount || Number.isNaN(num) || num <= 0) {
      setQuickError('Enter an amount above 0.');
      return;
    }

    setQuickError('');
    onQuickAdd({
      title: trimmed,
      amount: num,
      category: quickCategory,
      paymentMethod: quickPayment,
      date: getTodayDateString(),
      time: getCurrentTimeString(),
    });
    setQuickTitle('');
    setQuickAmount('');
  };

  const currencySymbol = (CURRENCIES[settings.currency] ?? CURRENCIES.PKR).symbol;

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <section
        aria-label="Spending summary"
        className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Today&apos;s Spend</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
            {formatCurrency(metrics.todayTotal, settings.currency)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 flex items-center gap-1.5">
            <span>{metrics.todayCount} {metrics.todayCount === 1 ? 'entry' : 'entries'}</span>
            {settings.dailyTarget > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    metrics.todayTotal > settings.dailyTarget
                      ? 'text-red-700 font-medium'
                      : 'text-teal-700 font-medium'
                  }
                >
                  {metrics.todayTotal > settings.dailyTarget ? 'Above target' : 'Within target'}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Last 7 Days</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
            {formatCurrency(metrics.weekTotal, settings.currency)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Daily avg{' '}
            <span className="font-mono tabular-nums text-slate-700">
              {formatCurrency(Math.round(metrics.weekTotal / 7), settings.currency)}
            </span>
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">This Month</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
            {formatCurrency(metrics.monthTotal, settings.currency)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 flex items-center gap-1.5">
            <span>{metrics.monthCount} transactions</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-700">
              {Math.round(metrics.budgetRatio * 100)}% of budget
            </span>
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Monthly Remaining</div>
          <div
            className={`mt-1.5 text-2xl font-semibold font-mono tabular-nums tracking-tight ${
              metrics.remaining < 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {metrics.remaining < 0
              ? `-${formatCurrency(Math.abs(metrics.remaining), settings.currency)}`
              : formatCurrency(metrics.remaining, settings.currency)}
          </div>
          <div className="mt-1.5 text-xs flex items-center gap-1.5">
            <span
              className={`font-medium ${
                metrics.budgetStatus === 'Over Budget'
                  ? 'text-red-700'
                  : metrics.budgetStatus === 'Near Limit'
                    ? 'text-amber-700'
                    : 'text-teal-700'
              }`}
            >
              {metrics.budgetStatus}
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="text-slate-500 hover:text-slate-900 underline underline-offset-2"
            >
              Edit cap
            </button>
          </div>
        </div>
      </section>

      {/* Inline Quick Add Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h2 className="text-sm font-semibold text-slate-900">Quick Log Today</h2>
          {quickError && (
            <span className="text-xs font-medium text-red-600">{quickError}</span>
          )}
        </div>
        <form
          onSubmit={handleQuickSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
        >
          <div className="md:col-span-4">
            <label htmlFor="quick-title" className="sr-only">
              Expense description
            </label>
            <input
              id="quick-title"
              type="text"
              maxLength={80}
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="What did you spend on? (e.g., Coffee, Bus fare)"
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="quick-amount" className="sr-only">
              Amount
            </label>
            <input
              id="quick-amount"
              type="number"
              step="any"
              min="0.01"
              value={quickAmount}
              onChange={(e) => setQuickAmount(e.target.value)}
              placeholder={`Amount (${currencySymbol})`}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="quick-category" className="sr-only">
              Category
            </label>
            <select
              id="quick-category"
              value={quickCategory}
              onChange={(e) => setQuickCategory(e.target.value as ExpenseCategory)}
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="quick-payment" className="sr-only">
              Payment Method
            </label>
            <select
              id="quick-payment"
              value={quickPayment}
              onChange={(e) => setQuickPayment(e.target.value as PaymentMethod)}
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full h-10 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Entry</span>
            </button>
          </div>
        </form>
      </section>

      {expenses.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center">
          <h3 className="text-base font-semibold text-slate-900">
            No expenses recorded yet
          </h3>
          <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
            Use the Quick Log bar above to record your first daily expense, or load a realistic week of sample transactions to explore the charts and budgets.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="h-10 px-5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Log First Expense
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="h-10 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Load Sample Data
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Trend Chart & Category Share */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 flex flex-col">
              <SpendingChart
                expenses={expenses}
                currency={settings.currency}
                dailyTarget={settings.dailyTarget}
                days={14}
              />
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-4">
                  <h3 className="text-base font-semibold text-slate-900">
                    This Month by Category
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('analytics')}
                    className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
                  >
                    Full breakdown
                  </button>
                </div>

                {categoryBreakdown.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    No expenses logged in the current month yet.
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {categoryBreakdown.map((item) => (
                      <div key={item.category}>
                        <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                          <span className="font-medium text-slate-800 truncate">
                            {item.category}
                          </span>
                          <div className="flex items-baseline gap-2 shrink-0">
                            <span className="text-slate-400 font-mono tabular-nums">
                              {Math.round(item.share)}%
                            </span>
                            <span className="font-mono tabular-nums font-medium text-slate-900">
                              {formatCurrency(item.total, settings.currency)}
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(3, item.share)}%`,
                              backgroundColor: CATEGORY_BAR_COLORS[item.category],
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Active categories</span>
                <span className="font-mono tabular-nums text-slate-700 font-medium">
                  {categoryBreakdown.length} of {CATEGORIES.length}
                </span>
              </div>
            </div>
          </section>

          {/* Daily Grouped Recent Activity */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Recent Daily Log
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Grouped by day with daily subtotals
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
              >
                View all transactions
              </button>
            </div>

            <div className="divide-y divide-slate-200">
              {groupedRecentDays.map((group) => (
                <div key={group.date}>
                  <div className="px-5 py-2.5 bg-slate-50 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {formatDisplayDate(group.date)}
                      <span className="ml-2 font-normal text-slate-400 font-mono tabular-nums">
                        {group.date}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800">
                      {formatCurrency(group.total, settings.currency)}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {item.title}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                            <span>{item.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.paymentMethod}</span>
                            {item.time && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {formatDisplayTime(item.time)}
                                </span>
                              </>
                            )}
                            {item.note && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-400 truncate max-w-[220px]">
                                  {item.note}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                            {formatCurrency(item.amount, settings.currency)}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(item)}
                              aria-label={`Edit ${item.title}`}
                              className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteRequest(item)}
                              aria-label={`Delete ${item.title}`}
                              className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
