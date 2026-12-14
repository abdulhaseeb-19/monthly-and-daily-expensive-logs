import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Pencil, Search, Trash2 } from 'lucide-react';
import {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  PaymentMethod,
} from '../types/expense';
import {
  CATEGORIES,
  PAYMENT_METHODS,
  exportExpensesToCsv,
  formatCurrency,
  formatDisplayDate,
  formatDisplayTime,
  getTodayDateString,
  offsetDateString,
} from '../utils/storage';

interface TransactionsViewProps {
  expenses: Expense[];
  currency: CurrencyCode;
  onEdit: (expense: Expense) => void;
  onDeleteRequest: (expense: Expense) => void;
  onOpenAddModal: () => void;
}

type DateRangePreset = 'all' | 'today' | 'week' | 'month';
type SortField = 'date' | 'amount';
type SortDir = 'asc' | 'desc';

export default function TransactionsView({
  expenses,
  currency,
  onEdit,
  onDeleteRequest,
  onOpenAddModal,
}: TransactionsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'all'>('all');
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod | 'all'>('all');
  const [dateRange, setDateRange] = useState<DateRangePreset>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const today = getTodayDateString();
  const weekStart = offsetDateString(6);
  const monthPrefix = today.slice(0, 7);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return expenses
      .filter((item) => {
        if (q) {
          const matchesTitle = item.title.toLowerCase().includes(q);
          const matchesNote = (item.note || '').toLowerCase().includes(q);
          const matchesCat = item.category.toLowerCase().includes(q);
          if (!matchesTitle && !matchesNote && !matchesCat) return false;
        }
        if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
        if (selectedPayment !== 'all' && item.paymentMethod !== selectedPayment) return false;

        if (dateRange === 'today' && item.date !== today) return false;
        if (dateRange === 'week' && (item.date < weekStart || item.date > today)) return false;
        if (dateRange === 'month' && !item.date.startsWith(monthPrefix)) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortField === 'amount') {
          return sortDir === 'desc' ? b.amount - a.amount : a.amount - b.amount;
        }
        const cmpDate = a.date.localeCompare(b.date);
        if (cmpDate !== 0) return sortDir === 'desc' ? -cmpDate : cmpDate;
        const cmpTime = (a.time || '').localeCompare(b.time || '');
        if (cmpTime !== 0) return sortDir === 'desc' ? -cmpTime : cmpTime;
        return sortDir === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt;
      });
  }, [
    expenses,
    searchQuery,
    selectedCategory,
    selectedPayment,
    dateRange,
    sortField,
    sortDir,
    today,
    weekStart,
    monthPrefix,
  ]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedPayment('all');
    setDateRange('all');
  };

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedCategory !== 'all' ||
    selectedPayment !== 'all' ||
    dateRange !== 'all';

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Date Segmented Filter */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'Last 7 Days' },
                { id: 'month', label: 'This Month' },
              ] as Array<{ id: DateRangePreset; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDateRange(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  dateRange === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                Reset filters
              </button>
            )}
            <button
              type="button"
              onClick={() => exportExpensesToCsv(filteredExpenses, currency)}
              disabled={filteredExpenses.length === 0}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by description, note, or category..."
              aria-label="Search transactions"
              className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as ExpenseCategory | 'all')
              }
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by payment method"
              value={selectedPayment}
              onChange={(e) =>
                setSelectedPayment(e.target.value as PaymentMethod | 'all')
              }
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            >
              <option value="all">All Payment Methods</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Ledger Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {filteredExpenses.length}
            </strong>{' '}
            {filteredExpenses.length === 1 ? 'expense' : 'expenses'}
          </span>
          <span>
            Total:{' '}
            <strong className="font-mono tabular-nums text-slate-900 text-sm">
              {formatCurrency(filteredTotal, currency)}
            </strong>
          </span>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-800">
              {expenses.length === 0
                ? 'No transactions recorded yet.'
                : 'No transactions match your current filters.'}
            </p>
            <div className="mt-4">
              {expenses.length === 0 ? (
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="h-10 px-4 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors"
                >
                  Log First Expense
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-10 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Date</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 whitespace-nowrap">Method</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('amount')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                    >
                      <span>Amount</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredExpenses.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-5 whitespace-nowrap">
                      <div className="text-slate-800 font-medium text-xs">
                        {formatDisplayDate(item.date)}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        {item.date}
                        {item.time ? ` · ${formatDisplayTime(item.time)}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <div className="font-medium text-slate-900 truncate">
                        {item.title}
                      </div>
                      {item.note && (
                        <div className="text-xs text-slate-500 truncate">
                          {item.note}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-700">
                      {item.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-500">
                      {item.paymentMethod}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(item.amount, currency)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          aria-label={`Edit ${item.title}`}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
