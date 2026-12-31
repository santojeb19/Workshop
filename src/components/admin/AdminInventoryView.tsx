import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  MinusCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatRupees, type InventoryPart } from '../../data/garageData';
import {
  createAdminPart,
  deleteAdminPart,
  fetchAdminInventory,
  logAdminPartUsage,
  updateAdminPart,
  type InventoryUsageRecord,
} from '../../lib/api';

interface AdminInventoryViewProps {
  onDataChanged: () => void;
}

const PART_CATEGORIES = [
  'All',
  'Oils & Lubricants',
  'Filters',
  'Brakes',
  'Electrical',
  'Engine & Clutch',
  'Tyres',
  'General Spares',
];

export default function AdminInventoryView({
  onDataChanged,
}: AdminInventoryViewProps) {
  const [parts, setParts] = useState<InventoryPart[]>([]);
  const [usageLogs, setUsageLogs] = useState<InventoryUsageRecord[]>([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryPart | null>(null);
  const [partForm, setPartForm] = useState({
    partCode: '',
    name: '',
    category: 'General Spares',
    brand: '',
    purchasePrice: '0',
    sellingPrice: '0',
    quantity: '0',
    minStock: '5',
    supplierName: '',
  });
  const [saving, setSaving] = useState(false);

  const [usageTarget, setUsageTarget] = useState<InventoryPart | null>(null);
  const [usageQty, setUsageQty] = useState('1');
  const [usageNote, setUsageNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<InventoryPart | null>(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminInventory({
        search: search.trim() || undefined,
        category,
        lowStockOnly,
      });
      setParts(res.parts);
      setLowStockCount(res.lowStockCount);
      setUsageLogs(res.usageLogs);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load spare parts.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, category, lowStockOnly]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadInventory(), 150);
    return () => window.clearTimeout(t);
  }, [loadInventory]);

  const openAdd = () => {
    setEditing(null);
    setPartForm({
      partCode: `SP-${Math.floor(200 + Math.random() * 799)}`,
      name: '',
      category: 'General Spares',
      brand: '',
      purchasePrice: '100',
      sellingPrice: '150',
      quantity: '10',
      minStock: '5',
      supplierName: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: InventoryPart) => {
    setEditing(p);
    setPartForm({
      partCode: p.partCode,
      name: p.name,
      category: p.category,
      brand: p.brand,
      purchasePrice: String(p.purchasePrice),
      sellingPrice: String(p.sellingPrice),
      quantity: String(p.quantity),
      minStock: String(p.minStock),
      supplierName: p.supplierName,
    });
    setModalOpen(true);
  };

  const handleSavePart = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        partCode: partForm.partCode.trim().toUpperCase(),
        name: partForm.name.trim(),
        category: partForm.category.trim(),
        brand: partForm.brand.trim(),
        purchasePrice: Number(partForm.purchasePrice) || 0,
        sellingPrice: Number(partForm.sellingPrice) || 0,
        quantity: Number(partForm.quantity) || 0,
        minStock: Number(partForm.minStock) || 0,
        supplierName: partForm.supplierName.trim(),
      };
      if (editing) {
        await updateAdminPart(editing.id, payload);
      } else {
        await createAdminPart(payload);
      }
      setModalOpen(false);
      await loadInventory();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save spare part.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogUsage = async (e: FormEvent) => {
    e.preventDefault();
    if (!usageTarget) return;
    setSaving(true);
    setError('');
    try {
      await logAdminPartUsage(usageTarget.id, {
        quantityUsed: Number(usageQty) || 1,
        note: usageNote.trim(),
      });
      setUsageTarget(null);
      await loadInventory();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to log stock usage.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePart = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError('');
    try {
      await deleteAdminPart(deleteTarget.id);
      setDeleteTarget(null);
      await loadInventory();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete spare part.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Spare Parts &amp; Inventory
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Track OEM spare parts stock, pricing, suppliers, usage history, and
            minimum-stock alerts.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Spare Part
        </button>
      </div>

      {lowStockCount > 0 && (
        <div
          role="status"
          className="rounded-2xl bg-amber-950/40 border border-amber-500/40 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm text-amber-200">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <span>
              <strong>Low Stock Warning:</strong> {lowStockCount} spare part(s)
              have reached or fallen below minimum stock level.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLowStockOnly((prev) => !prev)}
            className="min-h-[34px] px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-xs font-bold text-amber-200 border border-amber-500/30"
          >
            {lowStockOnly ? 'Show All Parts' : 'View Low Stock Only'}
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Part ID, name, brand, supplier..."
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
        >
          {PART_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              Category: {cat}
            </option>
          ))}
        </select>

        <label className="min-h-[42px] px-3.5 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-neutral-200 inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
            className="accent-[#F05A1A] w-4 h-4"
          />
          <span>Low Stock Alerts</span>
        </label>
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

      {/* Inventory Table */}
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#141518] text-xs uppercase tracking-wider text-neutral-400">
                <th className="py-3.5 px-4 font-semibold">Part ID</th>
                <th className="py-3.5 px-4 font-semibold">Spare Part Name</th>
                <th className="py-3.5 px-4 font-semibold">Category &amp; Brand</th>
                <th className="py-3.5 px-4 font-semibold">Purchase</th>
                <th className="py-3.5 px-4 font-semibold">Selling</th>
                <th className="py-3.5 px-4 font-semibold">Available / Min</th>
                <th className="py-3.5 px-4 font-semibold">Supplier</th>
                <th className="py-3.5 px-4 font-semibold">Last Updated</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-neutral-400">
                    Loading inventory...
                  </td>
                </tr>
              ) : parts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-neutral-400">
                    No spare parts match your filter.
                  </td>
                </tr>
              ) : (
                parts.map((p) => (
                  <tr
                    key={p.id}
                    className={`hover:bg-white/[0.03] transition-colors ${
                      p.isLowStock ? 'bg-amber-950/15' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#F5A07A] whitespace-nowrap">
                      {p.partCode}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-white">
                      <div>{p.name}</div>
                      {p.isLowStock && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 mt-0.5">
                          <AlertTriangle className="w-3 h-3" /> Low Stock Alert
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-300 whitespace-nowrap">
                      <div>{p.category}</div>
                      <div className="text-xs text-neutral-400">{p.brand}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-neutral-300 whitespace-nowrap">
                      {formatRupees(p.purchasePrice)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-white font-semibold whitespace-nowrap">
                      {formatRupees(p.sellingPrice)}
                    </td>
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                      <span
                        className={`font-bold ${
                          p.isLowStock ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      >
                        {p.quantity}
                      </span>{' '}
                      <span className="text-neutral-500">/ min {p.minStock}</span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-300 whitespace-nowrap">
                      {p.supplierName || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-neutral-400 whitespace-nowrap">
                      {p.lastUpdated}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setUsageTarget(p);
                            setUsageQty('1');
                            setUsageNote('');
                          }}
                          title="Log stock usage"
                          className="p-2 rounded-lg bg-[#F05A1A]/15 hover:bg-[#F05A1A]/30 text-[#F5A07A]"
                        >
                          <MinusCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-200"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          aria-label={`Delete ${p.name}`}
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

      {/* Recent Stock Usage Log */}
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
        <h3 className="font-display text-base font-bold text-white mb-3">
          Recent Stock Usage History
        </h3>
        {usageLogs.length === 0 ? (
          <p className="text-xs text-neutral-400">
            No stock deductions logged yet.
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            {usageLogs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#111214] border border-white/10 px-3.5 py-2.5"
              >
                <div>
                  <span className="font-mono text-[#F5A07A] mr-2">
                    {log.part_code}
                  </span>
                  <span className="font-semibold text-white">
                    {log.quantity_used}× {log.part_name}
                  </span>
                  {log.booking_code && (
                    <span className="text-neutral-400 ml-2">
                      (Booking {log.booking_code})
                    </span>
                  )}
                  {log.note && (
                    <span className="text-neutral-500 ml-2">— {log.note}</span>
                  )}
                </div>
                <span className="font-mono text-neutral-400">
                  {new Date(log.used_at).toLocaleString('en-IN', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Part Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
              <h3 className="font-display text-xl font-extrabold text-white">
                {editing ? `Edit ${editing.partCode}` : 'Add Spare Part'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePart} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Part ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={partForm.partCode}
                    onChange={(e) =>
                      setPartForm({
                        ...partForm,
                        partCode: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Spare Part Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={partForm.name}
                    onChange={(e) =>
                      setPartForm({ ...partForm, name: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Category
                  </label>
                  <select
                    value={partForm.category}
                    onChange={(e) =>
                      setPartForm({ ...partForm, category: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  >
                    {PART_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={partForm.brand}
                    onChange={(e) =>
                      setPartForm({ ...partForm, brand: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Supplier Name
                  </label>
                  <input
                    type="text"
                    value={partForm.supplierName}
                    onChange={(e) =>
                      setPartForm({ ...partForm, supplierName: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Purchase (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={partForm.purchasePrice}
                    onChange={(e) =>
                      setPartForm({
                        ...partForm,
                        purchasePrice: e.target.value,
                      })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Selling (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={partForm.sellingPrice}
                    onChange={(e) =>
                      setPartForm({ ...partForm, sellingPrice: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={partForm.quantity}
                    onChange={(e) =>
                      setPartForm({ ...partForm, quantity: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Min Stock
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={partForm.minStock}
                    onChange={(e) =>
                      setPartForm({ ...partForm, minStock: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-neutral-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-sm font-bold text-white"
                >
                  {saving ? 'Saving...' : editing ? 'Update Part' : 'Add Part'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Stock Usage Modal */}
      {usageTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setUsageTarget(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl"
          >
            <h3 className="font-display text-lg font-extrabold text-white mb-1">
              Log Usage — {usageTarget.name}
            </h3>
            <p className="text-xs text-neutral-400 mb-4">
              Available quantity: {usageTarget.quantity} unit(s)
            </p>
            <form onSubmit={handleLogUsage} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  Quantity Used *
                </label>
                <input
                  type="number"
                  min={1}
                  max={usageTarget.quantity}
                  required
                  value={usageQty}
                  onChange={(e) => setUsageQty(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  Note
                </label>
                <input
                  type="text"
                  value={usageNote}
                  onChange={(e) => setUsageNote(e.target.value)}
                  placeholder="e.g. Replaced during periodic bay job"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setUsageTarget(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-white/5 text-sm font-semibold text-neutral-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-sm font-bold text-white"
                >
                  Deduct Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Part Confirmation */}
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
              Delete {deleteTarget.name}?
            </h3>
            <p className="text-sm text-neutral-300 mb-6">
              Part {deleteTarget.partCode} will be removed from workshop
              inventory.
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
                onClick={handleDeletePart}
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
