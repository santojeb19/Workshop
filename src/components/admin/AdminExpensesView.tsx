import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  IndianRupee,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatRupees, type ExpenseRecord } from '../../data/garageData';
import {
  createAdminExpense,
  deleteAdminExpense,
  fetchAdminExpenses,
  updateAdminExpense,
} from '../../lib/api';

interface AdminExpensesViewProps {
  onDataChanged: () => void;
}

const EXPENSE_CATEGORIES = [
  'Spare Parts Purchase',
  'Mechanic Salary',
  'Electricity Bill',
  'Workshop Rent',
  'Equipment Purchase',
  'Other',
];

const PAYMENT_METHODS = ['UPI', 'Cash', 'Bank Transfer', 'Card'];

export default function AdminExpensesView({
  onDataChanged,
}: AdminExpensesViewProps) {
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [summary, setSummary] = useState({
    totalRevenue: 0,
    totalExpenses: 0,
    monthlyExpenses: 0,
    netProfit: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseRecord | null>(null);
  const [form, setForm] = useState({
    category: 'Spare Parts Purchase',
    description: '',
    amount: '',
    expenseDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'UPI',
  });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseRecord | null>(null);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminExpenses({
        category: categoryFilter,
        search: search.trim() || undefined,
      });
      setExpenses(res.expenses);
      setSummary(res.summary);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load expenses.'
      );
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadExpenses(), 150);
    return () => window.clearTimeout(t);
  }, [loadExpenses]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      category: 'Spare Parts Purchase',
      description: '',
      amount: '',
      expenseDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'UPI',
    });
    setModalOpen(true);
  };

  const openEdit = (ex: ExpenseRecord) => {
    setEditing(ex);
    setForm({
      category: ex.category,
      description: ex.description,
      amount: String(ex.amount),
      expenseDate: ex.expenseDate,
      paymentMethod: ex.paymentMethod,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        category: form.category,
        description: form.description.trim(),
        amount: Number(form.amount),
        expenseDate: form.expenseDate,
        paymentMethod: form.paymentMethod,
      };
      if (editing) {
        await updateAdminExpense(editing.id, payload);
      } else {
        await createAdminExpense(payload);
      }
      setModalOpen(false);
      await loadExpenses();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save expense.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteAdminExpense(deleteTarget.id);
      setDeleteTarget(null);
      await loadExpenses();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete expense.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Expense Management
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Track spare parts purchases, salaries, rent, utilities, and
            equipment costs to calculate actual workshop net profit.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Record Expense
        </button>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Confirmed Revenue
            </span>
            <IndianRupee className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-mono text-2xl font-extrabold text-white">
            {formatRupees(summary.totalRevenue)}
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              This Month Expenses
            </span>
            <TrendingDown className="w-4 h-4 text-amber-400" />
          </div>
          <p className="font-mono text-2xl font-extrabold text-white">
            {formatRupees(summary.monthlyExpenses)}
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Total Expenses
            </span>
            <TrendingDown className="w-4 h-4 text-red-400" />
          </div>
          <p className="font-mono text-2xl font-extrabold text-white">
            {formatRupees(summary.totalExpenses)}
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Net Profit
            </span>
            <TrendingUp
              className={`w-4 h-4 ${
                summary.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            />
          </div>
          <p
            className={`font-mono text-2xl font-extrabold ${
              summary.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {formatRupees(summary.netProfit)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expense description or payment method..."
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white placeholder:text-neutral-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white"
        >
          <option value="All">Category: All</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3 text-sm text-red-200 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Expenses Table */}
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#141518] text-xs uppercase tracking-wider text-neutral-400">
                <th className="py-3.5 px-4 font-semibold">Date</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold">Description</th>
                <th className="py-3.5 px-4 font-semibold">Method</th>
                <th className="py-3.5 px-4 font-semibold text-right">Amount</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-neutral-400">
                    Loading expenses...
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-neutral-400">
                    No expenses recorded for this filter.
                  </td>
                </tr>
              ) : (
                expenses.map((ex) => (
                  <tr
                    key={ex.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-neutral-300 whitespace-nowrap">
                      {ex.expenseDate}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F05A1A]/15 text-[#F5A07A] border border-[#F05A1A]/30">
                        {ex.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-white">{ex.description}</td>
                    <td className="py-3.5 px-4 text-neutral-300 whitespace-nowrap">
                      {ex.paymentMethod}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-red-300 text-right whitespace-nowrap">
                      {formatRupees(ex.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(ex)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-200"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ex)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-red-500/25 text-neutral-400 hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Expense Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
              <h3 className="font-display text-xl font-extrabold text-white">
                {editing ? 'Edit Expense' : 'Record Workshop Expense'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  Expense Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  Description *
                </label>
                <input
                  type="text"
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="e.g. Monthly compressor maintenance, Motul stock"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.amount}
                    onChange={(e) =>
                      setForm({ ...form, amount: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.expenseDate}
                    onChange={(e) =>
                      setForm({ ...form, expenseDate: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Payment Method
                  </label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) =>
                      setForm({ ...form, paymentMethod: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white/5 text-sm font-semibold text-neutral-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-sm font-bold text-white"
                >
                  {saving ? 'Saving...' : editing ? 'Update Expense' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl"
          >
            <h3 className="font-display text-lg font-extrabold text-white mb-2">
              Delete Expense?
            </h3>
            <p className="text-sm text-neutral-300 mb-6">
              Remove “{deleteTarget.description}” ({formatRupees(deleteTarget.amount)})
              from expense records?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white/5 text-sm font-semibold text-neutral-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-bold text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
