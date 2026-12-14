import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { BudgetSettings, Expense, ExpenseCategory } from '../types/expense';
import {
  CATEGORIES,
  CURRENCIES,
  formatCurrency,
  getTodayDateString,
} from '../utils/storage';

interface BudgetsViewProps {
  expenses: Expense[];
  settings: BudgetSettings;
  onSaveSettings: (next: BudgetSettings) => void;
}

export default function BudgetsView({
  expenses,
  settings,
  onSaveSettings,
}: BudgetsViewProps) {
  const [monthlyLimit, setMonthlyLimit] = useState(String(settings.monthlyLimit));
  const [dailyTarget, setDailyTarget] = useState(String(settings.dailyTarget));
  const [categoryLimits, setCategoryLimits] = useState<
    Partial<Record<ExpenseCategory, string>>
  >(() => {
    const initial: Partial<Record<ExpenseCategory, string>> = {};
    for (const cat of CATEGORIES) {
      const val = settings.categoryLimits[cat];
      initial[cat] = val !== undefined && val > 0 ? String(val) : '';
    }
    return initial;
  });
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setMonthlyLimit(String(settings.monthlyLimit));
    setDailyTarget(String(settings.dailyTarget));
    const nextCats: Partial<Record<ExpenseCategory, string>> = {};
    for (const cat of CATEGORIES) {
      const val = settings.categoryLimits[cat];
      nextCats[cat] = val !== undefined && val > 0 ? String(val) : '';
    }
    setCategoryLimits(nextCats);
  }, [settings]);

  const monthPrefix = getTodayDateString().slice(0, 7);

  const monthSpendByCategory = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    let total = 0;
    for (const exp of expenses) {
      if (!exp.date.startsWith(monthPrefix)) continue;
      total += exp.amount;
      map.set(exp.category, (map.get(exp.category) || 0) + exp.amount);
    }
    return { map, total };
  }, [expenses, monthPrefix]);

  const currencySymbol = (CURRENCIES[settings.currency] ?? CURRENCIES.PKR).symbol;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMonthly = Math.max(0, Number(monthlyLimit) || 0);
    const parsedDaily = Math.max(0, Number(dailyTarget) || 0);
    const nextCategoryLimits: Partial<Record<ExpenseCategory, number>> = {};

    for (const cat of CATEGORIES) {
      const raw = categoryLimits[cat];
      const num = Number(raw);
      if (raw && !Number.isNaN(num) && num > 0) {
        nextCategoryLimits[cat] = num;
      }
    }

    onSaveSettings({
      ...settings,
      monthlyLimit: parsedMonthly,
      dailyTarget: parsedDaily,
      categoryLimits: nextCategoryLimits,
    });

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const overallRatio =
    settings.monthlyLimit > 0
      ? monthSpendByCategory.total / settings.monthlyLimit
      : 0;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Overall Monthly & Daily Target */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Spending Limits &amp; Daily Target
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Set an overall monthly ceiling and daily spending benchmark to stay on pace.
            </p>
          </div>

          <button
            type="submit"
            className="h-10 px-5 inline-flex items-center gap-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4" />
                <span>Saved</span>
              </>
            ) : (
              <span>Save Budgets</span>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label
              htmlFor="monthly-limit"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Monthly Budget Ceiling ({currencySymbol})
            </label>
            <input
              id="monthly-limit"
              type="number"
              min="0"
              step="any"
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            />
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-500">Current month progress</span>
                <span className="font-mono tabular-nums font-medium text-slate-800">
                  {formatCurrency(monthSpendByCategory.total, settings.currency)} /{' '}
                  {formatCurrency(settings.monthlyLimit, settings.currency)}
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    overallRatio >= 1
                      ? 'bg-red-600'
                      : overallRatio >= 0.8
                        ? 'bg-amber-500'
                        : 'bg-teal-700'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, overallRatio * 100))}%` }}
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="daily-target"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Daily Spending Target ({currencySymbol})
            </label>
            <input
              id="daily-target"
              type="number"
              min="0"
              step="any"
              value={dailyTarget}
              onChange={(e) => setDailyTarget(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            />
            <p className="mt-2 text-xs text-slate-500">
              Displayed as a reference benchmark line on your daily spending trend chart.
            </p>
          </div>
        </div>
      </section>

      {/* Per-Category Caps */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Category Caps (Monthly)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Leave blank for categories without a fixed monthly cap.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {CATEGORIES.map((category) => {
            const spent = monthSpendByCategory.map.get(category) || 0;
            const rawCap = Number(categoryLimits[category] || 0);
            const hasCap = rawCap > 0;
            const ratio = hasCap ? spent / rawCap : 0;

            const statusText = !hasCap
              ? 'No cap'
              : ratio >= 1
                ? 'Over Budget'
                : ratio >= 0.8
                  ? 'Near Limit'
                  : 'On Track';

            return (
              <div
                key={category}
                className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                <div className="md:col-span-3">
                  <div className="text-sm font-medium text-slate-900">{category}</div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    Spent: {formatCurrency(spent, settings.currency)}
                  </div>
                </div>

                <div className="md:col-span-5">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span
                      className={`font-medium ${
                        statusText === 'Over Budget'
                          ? 'text-red-700'
                          : statusText === 'Near Limit'
                            ? 'text-amber-700'
                            : statusText === 'On Track'
                              ? 'text-teal-700'
                              : 'text-slate-400'
                      }`}
                    >
                      {statusText}
                    </span>
                    {hasCap && (
                      <span className="font-mono tabular-nums text-slate-500">
                        {Math.round(ratio * 100)}%
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        !hasCap
                          ? 'bg-slate-300'
                          : ratio >= 1
                            ? 'bg-red-600'
                            : ratio >= 0.8
                              ? 'bg-amber-500'
                              : 'bg-teal-700'
                      }`}
                      style={{
                        width: hasCap ? `${Math.min(100, ratio * 100)}%` : '0%',
                      }}
                    />
                  </div>
                </div>

                <div className="md:col-span-4">
                  <label htmlFor={`cap-${category}`} className="sr-only">
                    Monthly cap for {category}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono pointer-events-none">
                      {currencySymbol}
                    </span>
                    <input
                      id={`cap-${category}`}
                      type="number"
                      min="0"
                      step="any"
                      value={categoryLimits[category] ?? ''}
                      onChange={(e) =>
                        setCategoryLimits((prev) => ({
                          ...prev,
                          [category]: e.target.value,
                        }))
                      }
                      placeholder="No limit"
                      className="w-full h-9 pl-10 pr-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </form>
  );
}
