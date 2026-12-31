import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bike,
  CheckCircle2,
  Eye,
  Mail,
  MapPin,
  Phone,
  Save,
  Search,
  User,
  X,
} from 'lucide-react';
import {
  formatRupees,
  type BookingRecord,
  type PaymentRecord,
} from '../../data/garageData';
import {
  fetchAdminCustomerDetails,
  fetchAdminCustomers,
  updateAdminCustomer,
  type CustomerSummary,
  type CustomerVehicleHistory,
} from '../../lib/api';
import { StatusBadge } from './AdminCharts';

export default function AdminCustomersView() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [detailData, setDetailData] = useState<{
    customer: CustomerSummary;
    bookings: BookingRecord[];
    vehicles: CustomerVehicleHistory[];
    payments: PaymentRecord[];
  } | null>(null);
  const [profileTab, setProfileTab] = useState<
    'bookings' | 'vehicles' | 'payments'
  >('bookings');
  const [editAddress, setEditAddress] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [savedNotesToast, setSavedNotesToast] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminCustomers(search.trim() || undefined);
      setCustomers(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load customers.'
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCustomers();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadCustomers]);

  const openCustomerDetails = async (customerId: number) => {
    setLoadingDetails(true);
    setError('');
    setSavedNotesToast(false);
    try {
      const res = await fetchAdminCustomerDetails(customerId);
      setDetailData(res);
      setEditAddress(res.customer.address || '');
      setEditNotes(res.customer.notes || '');
      setProfileTab('bookings');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load customer profile.'
      );
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleSaveCustomerNotes = async () => {
    if (!detailData) return;
    setSavingNotes(true);
    setSavedNotesToast(false);
    try {
      await updateAdminCustomer(detailData.customer.id, {
        address: editAddress.trim(),
        notes: editNotes.trim(),
      });
      setSavedNotesToast(true);
      await loadCustomers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save customer notes.'
      );
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Customer Management
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Search riders by name or phone and view booking, vehicle, and
            payment history.
          </p>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, or email..."
            aria-label="Search customers by name or phone"
            className="w-full sm:w-72 min-h-[42px] pl-10 pr-3.5 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A] transition-colors"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3 text-sm text-red-200 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-2xl bg-[#181A1E] border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#141518] text-xs uppercase tracking-wider text-neutral-400">
                <th className="py-3.5 px-4 font-semibold">Customer</th>
                <th className="py-3.5 px-4 font-semibold">Contact &amp; Address</th>
                <th className="py-3.5 px-4 font-semibold">Registered</th>
                <th className="py-3.5 px-4 font-semibold">Bookings</th>
                <th className="py-3.5 px-4 font-semibold">Completed</th>
                <th className="py-3.5 px-4 font-semibold">Total Spent</th>
                <th className="py-3.5 px-4 font-semibold">Last Service</th>
                <th className="py-3.5 px-4 font-semibold text-right">
                  Profile
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-neutral-400">
                    Loading registered customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-neutral-400">
                    No customers match your search.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        {c.profilePhoto ? (
                          <img
                            src={c.profilePhoto}
                            alt={c.fullName}
                            className="w-9 h-9 rounded-full object-cover border border-white/15"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-[#F05A1A]/15 border border-[#F05A1A]/30 text-[#F5A07A] flex items-center justify-center font-bold text-xs shrink-0">
                            {c.fullName.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-white">
                            {c.fullName}
                          </div>
                          <div className="text-[11px] font-mono text-neutral-400">
                            ID #{c.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-neutral-200">
                        {c.mobile || '—'}
                      </div>
                      <div className="text-xs text-neutral-400">{c.email}</div>
                      {c.address && (
                        <div className="text-xs text-neutral-500 max-w-[220px] truncate">
                          {c.address}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-neutral-400 whitespace-nowrap">
                      {c.createdAt.slice(0, 10)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-neutral-200">
                      {c.bookingCount}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-sky-300">
                      {c.completedCount}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-emerald-400 whitespace-nowrap">
                      {formatRupees(c.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-neutral-400 whitespace-nowrap">
                      {c.lastBookingDate || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={loadingDetails}
                        onClick={() => openCustomerDetails(c.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-[#F05A1A] text-xs font-semibold text-neutral-200 hover:text-white inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        View Profile
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Customer Profile Modal */}
      {detailData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Customer profile for ${detailData.customer.fullName}`}
          onClick={() => setDetailData(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#F05A1A]/15 border border-[#F05A1A]/30 text-[#F05A1A] flex items-center justify-center">
                  <User className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-mono font-semibold text-[#F5A07A]">
                    Customer ID #{detailData.customer.id} · Joined{' '}
                    {detailData.customer.createdAt.slice(0, 10)}
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-white">
                    {detailData.customer.fullName}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailData(null)}
                aria-label="Close customer profile"
                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl bg-[#111214] border border-white/10 p-4 text-sm">
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F05A1A] shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-neutral-400">Mobile</p>
                  <p className="font-mono text-white">
                    {detailData.customer.mobile || '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#F05A1A] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs text-neutral-400">Email</p>
                  <p className="text-white truncate">
                    {detailData.customer.email}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs text-neutral-400">Completed / Total</p>
                <p className="font-mono font-bold text-white">
                  {detailData.customer.completedCount} /{' '}
                  {detailData.customer.bookingCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-400">Total Amount Spent</p>
                <p className="font-mono font-bold text-emerald-400">
                  {formatRupees(detailData.customer.totalSpent)}
                </p>
              </div>
            </div>

            {/* Editable Address & Customer Notes */}
            <div className="rounded-xl bg-[#111214] border border-white/10 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1">
                    <MapPin className="w-3.5 h-3.5 inline mr-1 text-[#F05A1A]" />
                    Customer Address
                  </label>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    placeholder="Street address, area..."
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[#181A1E] border border-white/15 text-xs text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1">
                    Internal Customer Notes
                  </label>
                  <input
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Preferred oil brand, VIP notes..."
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[#181A1E] border border-white/15 text-xs text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                {savedNotesToast ? (
                  <span className="text-xs text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Customer record saved
                  </span>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={() => void handleSaveCustomerNotes()}
                  className="min-h-[36px] px-3.5 rounded-lg bg-[#F05A1A] hover:bg-[#D84B10] text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  {savingNotes ? 'Saving...' : 'Save Profile Notes'}
                </button>
              </div>
            </div>

            {/* History Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
              {(
                [
                  {
                    id: 'bookings',
                    label: `Booking History (${detailData.bookings.length})`,
                  },
                  {
                    id: 'vehicles',
                    label: `Vehicle History (${detailData.vehicles.length})`,
                  },
                  {
                    id: 'payments',
                    label: `Payment History (${detailData.payments.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setProfileTab(tab.id)}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
                    profileTab === tab.id
                      ? 'bg-[#F05A1A] text-white'
                      : 'bg-white/5 text-neutral-300 hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {profileTab === 'bookings' && (
              <div className="space-y-2.5">
                {detailData.bookings.length === 0 ? (
                  <p className="text-sm text-neutral-400">No bookings yet.</p>
                ) : (
                  detailData.bookings.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl bg-[#111214] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-mono text-[#F5A07A]">
                          {b.bookingCode} · {b.bookingDate} · {b.preferredTime}
                        </p>
                        <p className="font-semibold text-white text-sm mt-0.5">
                          {b.serviceTitle} — {b.bikeModel}
                        </p>
                        <p className="text-xs text-neutral-400">
                          {b.assignedMechanicName
                            ? `Mechanic: ${b.assignedMechanicName}`
                            : 'Mechanic unassigned'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-semibold text-white">
                          {formatRupees(b.finalPrice || b.estimatedMinPrice)}
                        </span>
                        <StatusBadge status={b.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {profileTab === 'vehicles' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {detailData.vehicles.length === 0 ? (
                  <p className="text-sm text-neutral-400">
                    No vehicles recorded yet.
                  </p>
                ) : (
                  detailData.vehicles.map((v, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#111214] border border-white/10 p-4 flex items-start gap-3"
                    >
                      <Bike
                        className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-sm">
                        <p className="font-bold text-white">
                          {v.bikeBrand ? `${v.bikeBrand} ` : ''}
                          {v.bikeModel}
                        </p>
                        <p className="font-mono text-xs text-[#F5A07A]">
                          {v.vehicleNumber}
                        </p>
                        <p className="text-xs text-neutral-400 mt-1">
                          {v.bikeType}
                          {v.manufacturingYear ? ` · ${v.manufacturingYear}` : ''}
                          {v.kilometresDriven ? ` · ${v.kilometresDriven}` : ''}
                        </p>
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Last Serviced: {v.lastServiced}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {profileTab === 'payments' && (
              <div className="space-y-2.5">
                {detailData.payments.length === 0 ? (
                  <p className="text-sm text-neutral-400">
                    No payment invoices recorded yet.
                  </p>
                ) : (
                  detailData.payments.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl bg-[#111214] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-mono text-xs text-[#F5A07A]">
                          {p.invoiceNumber} · {p.paymentDate || 'Unpaid'} ·{' '}
                          {p.paymentMethod}
                        </p>
                        <p className="font-semibold text-white mt-0.5">
                          {p.serviceDescription}
                        </p>
                      </div>
                      <div className="text-right font-mono">
                        <p className="text-emerald-400 font-bold">
                          Paid: {formatRupees(p.amountPaid)}
                        </p>
                        <p className="text-xs text-neutral-400">
                          Total: {formatRupees(p.finalPayable)} ({p.paymentStatus})
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
