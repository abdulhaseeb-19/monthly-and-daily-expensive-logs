import { useMemo, useState } from 'react';
import {
  BudgetSettings,
  Expense,
  ExpenseCategory,
  PaymentMethod,
} from '../types/expense';
import {
  CATEGORY_BAR_COLORS,
  formatCurrency,
  formatDisplayDate,
  getTodayDateString,
  offsetDateString,
} from '../utils/storage';
import SpendingChart from './SpendingChart';

interface AnalyticsViewProps {
  expenses: Expense[];
  settings: BudgetSettings;
  onOpenAddModal: () => void;
}

export default function AnalyticsView({
  expenses,
  settings,
  onOpenAddModal,
}: AnalyticsViewProps) {
  const [windowDays, setWindowDays] = useState<14 | 30>(30);

  const today = getTodayDateString();
  const cutoffDate = offsetDateString(windowDays - 1);

  const windowExpenses = useMemo(
    () => expenses.filter((e) => e.date >= cutoffDate && e.date <= today),
    [expenses, cutoffDate, today]
  );

  const stats = useMemo(() => {
    const total = windowExpenses.reduce((sum, e) => sum + e.amount, 0);
    const activeDaysMap = new Map<string, number>();
    const categoryMap = new Map<ExpenseCategory, { total: number; count: number }>();
    const paymentMap = new Map<PaymentMethod, { total: number; count: number }>();

    for (const exp of windowExpenses) {
      activeDaysMap.set(exp.date, (activeDaysMap.get(exp.date) || 0) + exp.amount);

      const catPrev = categoryMap.get(exp.category) || { total: 0, count: 0 };
      categoryMap.set(exp.category, {
        total: catPrev.total + exp.amount,
        count: catPrev.count + 1,
      });

      const pmPrev = paymentMap.get(exp.paymentMethod) || { total: 0, count: 0 };
      paymentMap.set(exp.paymentMethod, {
        total: pmPrev.total + exp.amount,
        count: pmPrev.count + 1,
      });
    }

    const activeDaysCount = activeDaysMap.size;
    const avgPerActiveDay = activeDaysCount > 0 ? total / activeDaysCount : 0;
    const avgPerCalendarDay = total / windowDays;

    const topDays = Array.from(activeDaysMap.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    const categories = Array.from(categoryMap.entries())
      .map(([category, data]) => ({
        category,
        total: data.total,
        count: data.count,
        share: total > 0 ? (data.total / total) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const payments = Array.from(paymentMap.entries())
      .map(([method, data]) => ({
        method,
        total: data.total,
        count: data.count,
        share: total > 0 ? (data.total / total) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return {
      total,
      activeDaysCount,
      avgPerActiveDay,
      avgPerCalendarDay,
      topDays,
      categories,
      payments,
    };
  }, [windowExpenses, windowDays]);

  if (expenses.length === 0) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center">
        <h3 className="text-base font-semibold text-slate-900">
          Analytics appear once expenses are logged
        </h3>
        <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
          Track spending across categories, payment methods, and peak spending days as soon as you add your first entry.
        </p>
        <button
          type="button"
          onClick={onOpenAddModal}
          className="mt-5 h-10 px-5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors"
        >
          Log First Expense
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Window Selector + Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setWindowDays(14)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              windowDays === 14
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Last 14 Days
          </button>
          <button
            type="button"
            onClick={() => setWindowDays(30)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              windowDays === 30
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Last 30 Days
          </button>
        </div>

        <div className="text-xs text-slate-600 flex items-center gap-3">
          <span>
            Active days:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {stats.activeDaysCount}/{windowDays}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Avg on spend days:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {formatCurrency(Math.round(stats.avgPerActiveDay), settings.currency)}
            </strong>
          </span>
        </div>
      </div>

      {/* Main Trend Chart */}
      <SpendingChart
        expenses={expenses}
        currency={settings.currency}
        dailyTarget={settings.dailyTarget}
        days={windowDays}
      />

      {/* Category & Payment / Top Days Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900 mb-4">
            Category Distribution ({windowDays} Days)
          </h3>

          {stats.categories.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No spending recorded in this window.
            </p>
          ) : (
            <div className="space-y-4">
              {stats.categories.map((cat) => (
                <div key={cat.category}>
                  <div className="flex items-baseline justify-between gap-2 text-sm mb-1.5">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-medium text-slate-900 truncate">
                        {cat.category}
                      </span>
                      <span className="text-xs text-slate-400">
                        {cat.count} {cat.count === 1 ? 'entry' : 'entries'}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2.5 shrink-0">
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        {cat.share.toFixed(1)}%
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(cat.total, settings.currency)}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(2, cat.share)}%`,
                        backgroundColor: CATEGORY_BAR_COLORS[cat.category],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-3">
              Payment Methods
            </h3>
            {stats.payments.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No payment data.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.payments.map((pm) => (
                  <div
                    key={pm.method}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <div>
                      <div className="font-medium text-slate-800">{pm.method}</div>
                      <div className="text-xs text-slate-500">
                        {pm.count} {pm.count === 1 ? 'transaction' : 'transactions'} ·{' '}
                        <span className="font-mono tabular-nums">
                          {Math.round(pm.share)}%
                        </span>
                      </div>
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(pm.total, settings.currency)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex-1">
            <h3 className="text-base font-semibold text-slate-900 mb-3">
              Highest Spend Days
            </h3>
            {stats.topDays.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No daily records yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.topDays.map((day, idx) => (
                  <div
                    key={day.date}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        0{idx + 1}.
                      </span>
                      <div>
                        <div className="font-medium text-slate-800">
                          {formatDisplayDate(day.date)}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-400">
                          {day.date}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(day.amount, settings.currency)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
