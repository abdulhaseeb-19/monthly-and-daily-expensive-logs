import { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarPlus,
  Download,
  LayoutDashboard,
  ListOrdered,
  Menu,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import AnalyticsView from './components/AnalyticsView';
import BudgetsView from './components/BudgetsView';
import ConfirmDialog from './components/ConfirmDialog';
import ExpenseModal from './components/ExpenseModal';
import OverviewView from './components/OverviewView';
import TransactionsView from './components/TransactionsView';
import {
  BudgetSettings,
  CurrencyCode,
  Expense,
  ViewMode,
} from './types/expense';
import {
  CURRENCIES,
  exportExpensesToCsv,
  generateSampleExpenses,
  loadExpenses,
  loadSettings,
  saveExpenses,
  saveSettings,
} from './utils/storage';

const NAV_ITEMS: Array<{
  id: ViewMode;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ListOrdered },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'budgets', label: 'Budgets', icon: SlidersHorizontal },
];

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>(() => loadExpenses());
  const [settings, setSettings] = useState<BudgetSettings>(() => loadSettings());
  const [activeView, setActiveView] = useState<ViewMode>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveExpenses(expenses);
  }, [expenses]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const handleSaveExpense = (
    data: Omit<Expense, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setExpenses((prev) =>
        prev.map((item) => (item.id === existingId ? { ...item, ...data } : item))
      );
      showToast('Expense updated');
    } else {
      const created: Expense = {
        ...data,
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
      };
      setExpenses((prev) => [created, ...prev]);
      showToast('Expense added');
    }
  };

  const handleOpenAddModal = () => {
    setEditingExpense(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (expense: Expense) => {
    setEditingExpense(expense);
    setModalOpen(true);
  };

  const handleConfirmDeleteSingle = () => {
    if (!expenseToDelete) return;
    setExpenses((prev) => prev.filter((item) => item.id !== expenseToDelete.id));
    setExpenseToDelete(null);
    showToast('Expense deleted');
  };

  const handleConfirmClearAll = () => {
    setExpenses([]);
    setClearAllConfirmOpen(false);
    showToast('All expenses cleared');
  };

  const handleLoadSample = () => {
    const sample = generateSampleExpenses(settings.currency);
    setExpenses((prev) => [...sample, ...prev]);
    if (settings.currency === 'USD' || settings.currency === 'EUR' || settings.currency === 'GBP') {
      setSettings((prev) => ({
        ...prev,
        monthlyLimit: 1200,
        dailyTarget: 40,
      }));
    }
    showToast('Sample expenses loaded');
  };

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    setSettings((prev) => ({ ...prev, currency: nextCurrency }));
    showToast(`Currency switched to ${nextCurrency}`);
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between p-4">
      <div>
        <div className="px-2.5 py-2 mb-6 flex items-center justify-between">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Rozana
          </span>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close menu"
            className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full h-10 px-3 flex items-center gap-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-teal-700' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 space-y-3">
        <div>
          <label
            htmlFor="sidebar-currency"
            className="block text-xs font-medium text-slate-500 mb-1.5 px-1"
          >
            Currency
          </label>
          <select
            id="sidebar-currency"
            value={settings.currency}
            onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
            className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-teal-700"
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => exportExpensesToCsv(expenses, settings.currency)}
            disabled={expenses.length === 0}
            className="w-full h-9 px-2.5 flex items-center gap-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Export CSV</span>
          </button>

          {expenses.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                handleLoadSample();
                setMobileNavOpen(false);
              }}
              className="w-full h-9 px-2.5 flex items-center gap-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Load Sample Week</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setClearAllConfirmOpen(true)}
              className="w-full h-9 px-2.5 flex items-center gap-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Clear All Expenses</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white border-r border-slate-200 h-full z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-slate-900 lg:hidden whitespace-nowrap">
                Rozana
              </span>
              <span className="text-slate-300 lg:hidden" aria-hidden="true">
                /
              </span>
              <span className="hidden lg:inline text-slate-400 whitespace-nowrap">
                Rozana
              </span>
              <span className="hidden lg:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="h-9 px-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeView === 'overview' && (
            <OverviewView
              expenses={expenses}
              settings={settings}
              onQuickAdd={(data) => handleSaveExpense(data)}
              onEdit={handleOpenEditModal}
              onDeleteRequest={setExpenseToDelete}
              onOpenAddModal={handleOpenAddModal}
              onLoadSample={handleLoadSample}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'transactions' && (
            <TransactionsView
              expenses={expenses}
              currency={settings.currency}
              onEdit={handleOpenEditModal}
              onDeleteRequest={setExpenseToDelete}
              onOpenAddModal={handleOpenAddModal}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView
              expenses={expenses}
              settings={settings}
              onOpenAddModal={handleOpenAddModal}
            />
          )}

          {activeView === 'budgets' && (
            <BudgetsView
              expenses={expenses}
              settings={settings}
              onSaveSettings={(next) => {
                setSettings(next);
                showToast('Budget settings saved');
              }}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Expense Modal */}
      <ExpenseModal
        isOpen={modalOpen}
        editingExpense={editingExpense}
        currency={settings.currency}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      {/* Delete Single Confirmation */}
      <ConfirmDialog
        isOpen={expenseToDelete !== null}
        title="Delete expense?"
        message={
          expenseToDelete
            ? `Remove "${expenseToDelete.title}" from your ledger? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        isDanger
        onConfirm={handleConfirmDeleteSingle}
        onCancel={() => setExpenseToDelete(null)}
      />

      {/* Clear All Confirmation */}
      <ConfirmDialog
        isOpen={clearAllConfirmOpen}
        title="Clear all expenses?"
        message="This will permanently remove every expense stored in this browser. Consider exporting a CSV backup first."
        confirmLabel="Clear All"
        isDanger
        onConfirm={handleConfirmClearAll}
        onCancel={() => setClearAllConfirmOpen(false)}
      />

      {/* Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
