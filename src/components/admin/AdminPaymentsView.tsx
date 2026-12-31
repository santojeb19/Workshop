import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  FileText,
  IndianRupee,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  formatRupees,
  type BookingRecord,
  type PaymentMethod,
  type PaymentRecord,
  type PaymentStatus,
} from '../../data/garageData';
import {
  fetchAdminPayments,
  fetchBookingInvoice,
  saveAdminPayment,
} from '../../lib/api';
import { openPrintableInvoice } from '../../lib/invoicePdf';

interface AdminPaymentsViewProps {
  onDataChanged: () => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Card', 'Online'];
const STATUS_FILTERS: ('All' | PaymentStatus)[] = [
  'All',
  'Paid',
  'Partially Paid',
  'Unpaid',
];

export default function AdminPaymentsView({
  onDataChanged,
}: AdminPaymentsViewProps) {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [unbilledBookings, setUnbilledBookings] = useState<BookingRecord[]>([]);
  const [summary, setSummary] = useState({
    totalCollected: 0,
    totalPendingBalance: 0,
    paidCount: 0,
    partialCount: 0,
    unpaidCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [formBookingId, setFormBookingId] = useState('');
  const [serviceDesc, setServiceDesc] = useState('');
  const [serviceAmount, setServiceAmount] = useState('0');
  const [partsCharges, setPartsCharges] = useState('0');
  const [labourCharges, setLabourCharges] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [amountPaid, setAmountPaid] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminPayments({
        search: search.trim() || undefined,
        status: statusFilter,
      });
      setPayments(res.payments);
      setUnbilledBookings(res.unbilledBookings);
      setSummary(res.summary);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load payments.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadPayments(), 150);
    return () => window.clearTimeout(t);
  }, [loadPayments]);

  const openForUnbilled = (booking?: BookingRecord) => {
    const target = booking || unbilledBookings[0];
    if (!target) return;
    const baseAmt = target.finalPrice || target.estimatedMinPrice || 0;
    const estParts = Math.round(baseAmt * 0.5);
    const estLabour = Math.max(0, baseAmt - estParts);
    setFormBookingId(String(target.id));
    setServiceDesc(`${target.serviceTitle} — ${target.bikeModel}`);
    setServiceAmount(String(baseAmt));
    setPartsCharges(String(estParts));
    setLabourCharges(String(estLabour));
    setDiscount('0');
    setAmountPaid(String(baseAmt));
    setPaymentMethod('UPI');
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setModalOpen(true);
  };

  const openForExisting = (p: PaymentRecord) => {
    setFormBookingId(String(p.bookingId));
    setServiceDesc(p.serviceDescription);
    setServiceAmount(String(p.serviceAmount));
    setPartsCharges(String(p.partsCharges));
    setLabourCharges(String(p.labourCharges));
    setDiscount(String(p.discount));
    setAmountPaid(String(p.amountPaid));
    setPaymentMethod((p.paymentMethod as PaymentMethod) || 'UPI');
    setPaymentDate(p.paymentDate || new Date().toISOString().slice(0, 10));
    setNotes(p.notes || '');
    setModalOpen(true);
  };

  const computedGross =
    (Number(serviceAmount) || 0) > 0
      ? (Number(serviceAmount) || 0) +
        (Number(partsCharges) || 0) +
        (Number(labourCharges) || 0)
      : (Number(partsCharges) || 0) + (Number(labourCharges) || 0);
  const computedPayable = Math.max(0, computedGross - (Number(discount) || 0));
  const computedPaid = Math.min(computedPayable, Number(amountPaid) || 0);
  const computedBalance = Math.max(0, computedPayable - computedPaid);

  const handleSavePayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!formBookingId) return;
    setSaving(true);
    setError('');
    try {
      await saveAdminPayment({
        bookingId: Number(formBookingId),
        serviceDescription: serviceDesc.trim(),
        serviceAmount: Number(serviceAmount) || 0,
        partsCharges: Number(partsCharges) || 0,
        labourCharges: Number(labourCharges) || 0,
        discount: Number(discount) || 0,
        amountPaid: Number(amountPaid) || 0,
        paymentDate,
        paymentMethod,
        notes: notes.trim(),
      });
      setModalOpen(false);
      await loadPayments();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save payment record.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleInvoice = async (bookingId: number) => {
    try {
      const inv = await fetchBookingInvoice(bookingId);
      openPrintableInvoice(inv);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to open PDF invoice.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Payments &amp; Billing
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Record confirmed payments (Cash, UPI, Card, Online), manage partial
            balances, and generate PDF invoices. Bookings are only marked Paid
            when a confirmed payment record is saved.
          </p>
        </div>

        <button
          type="button"
          disabled={unbilledBookings.length === 0}
          onClick={() => openForUnbilled()}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] disabled:opacity-45 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Record New Payment ({unbilledBookings.length} unbilled)
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Confirmed Collected
            </span>
            <IndianRupee className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-mono text-3xl font-extrabold text-white">
            {formatRupees(summary.totalCollected)}
          </p>
          <p className="text-xs text-emerald-400 mt-1">
            {summary.paidCount} paid · {summary.partialCount} partial
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Remaining Balances
            </span>
            <CreditCard className="w-4 h-4 text-amber-400" />
          </div>
          <p className="font-mono text-3xl font-extrabold text-white">
            {formatRupees(summary.totalPendingBalance)}
          </p>
          <p className="text-xs text-amber-300 mt-1">
            {summary.unpaidCount} unpaid invoice(s)
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Unbilled Active Bookings
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#F05A1A]" />
          </div>
          <p className="font-mono text-3xl font-extrabold text-white">
            {unbilledBookings.length}
          </p>
          <p className="text-xs text-neutral-400 mt-1">
            Bookings awaiting invoice creation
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
            placeholder="Search invoice no, booking ID, customer..."
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'All' | PaymentStatus)
          }
          className="min-h-[42px] px-3.5 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
        >
          {STATUS_FILTERS.map((st) => (
            <option key={st} value={st}>
              Payment Status: {st}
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

      {/* Invoices & Payments Table */}
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#141518] text-xs uppercase tracking-wider text-neutral-400">
                <th className="py-3.5 px-4 font-semibold">Invoice / Booking</th>
                <th className="py-3.5 px-4 font-semibold">Customer &amp; Service</th>
                <th className="py-3.5 px-4 font-semibold">Charges Breakdown</th>
                <th className="py-3.5 px-4 font-semibold">Final Payable</th>
                <th className="py-3.5 px-4 font-semibold">Paid / Balance</th>
                <th className="py-3.5 px-4 font-semibold">Method &amp; Date</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-neutral-400">
                    Loading payment records...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-neutral-400">
                    No payment invoices found.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                      <div className="font-semibold text-[#F5A07A]">
                        {p.invoiceNumber}
                      </div>
                      <div className="text-xs text-neutral-400">
                        {p.bookingCode}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">
                        {p.customerName}
                      </div>
                      <div className="text-xs text-neutral-400">
                        {p.serviceDescription}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-neutral-300 whitespace-nowrap">
                      <div>
                        Svc {formatRupees(p.serviceAmount)} · Parts{' '}
                        {formatRupees(p.partsCharges)}
                      </div>
                      <div>
                        Labour {formatRupees(p.labourCharges)} · Disc -
                        {formatRupees(p.discount)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-white whitespace-nowrap">
                      {formatRupees(p.finalPayable)}
                    </td>
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                      <div className="text-emerald-400 font-semibold">
                        Paid: {formatRupees(p.amountPaid)}
                      </div>
                      <div className="text-xs text-amber-300">
                        Bal: {formatRupees(p.remainingBalance)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-300 whitespace-nowrap">
                      <div>{p.paymentMethod}</div>
                      <div className="font-mono text-neutral-400">
                        {p.paymentDate || 'Pending'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                          p.paymentStatus === 'Paid'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : p.paymentStatus === 'Partially Paid'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-red-500/15 text-red-300 border-red-500/30'
                        }`}
                      >
                        {p.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openForExisting(p)}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-xs font-semibold text-white"
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleInvoice(p.bookingId)}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-[#F05A1A]/15 hover:bg-[#F05A1A] text-xs font-semibold text-[#F5A07A] hover:text-white inline-flex items-center gap-1 transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          PDF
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

      {/* Record / Update Payment Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
              <h3 className="font-display text-xl font-extrabold text-white">
                Billing &amp; Payment Confirmation
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="space-y-4">
              {unbilledBookings.some(
                (b) => String(b.id) === formBookingId
              ) && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Select Unbilled Booking *
                  </label>
                  <select
                    value={formBookingId}
                    onChange={(e) => {
                      const b = unbilledBookings.find(
                        (x) => String(x.id) === e.target.value
                      );
                      if (b) openForUnbilled(b);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white"
                  >
                    {unbilledBookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bookingCode} — {b.customerName} ({b.bikeModel} ·{' '}
                        {b.serviceTitle})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  Service Description
                </label>
                <input
                  type="text"
                  required
                  value={serviceDesc}
                  onChange={(e) => setServiceDesc(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Service Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={serviceAmount}
                    onChange={(e) => setServiceAmount(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Spare Parts (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={partsCharges}
                    onChange={(e) => setPartsCharges(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Labour (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={labourCharges}
                    onChange={(e) => setLabourCharges(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1">
                    Amount Paid (₹) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod)
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#111214] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                <div>
                  <span className="text-neutral-400">Final Payable: </span>
                  <strong className="font-mono text-white">
                    {formatRupees(computedPayable)}
                  </strong>
                </div>
                <div>
                  <span className="text-neutral-400">Paid: </span>
                  <strong className="font-mono text-emerald-400">
                    {formatRupees(computedPaid)}
                  </strong>
                </div>
                <div>
                  <span className="text-neutral-400">Balance: </span>
                  <strong className="font-mono text-amber-300">
                    {formatRupees(computedBalance)}
                  </strong>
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
                  {saving ? 'Saving...' : 'Confirm & Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
