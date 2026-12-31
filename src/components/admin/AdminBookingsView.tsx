import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Filter,
  PackagePlus,
  Search,
  Trash2,
  UserCheck,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatRupees,
  type BookingRecord,
  type BookingStatus,
  type InventoryPart,
  type MechanicRecord,
} from '../../data/garageData';
import {
  deleteAdminBooking,
  fetchAdminBookingDetail,
  fetchAdminBookings,
  fetchAdminInventory,
  fetchAdminMechanics,
  fetchBookingInvoice,
  issuePartToBooking,
  updateAdminBooking,
} from '../../lib/api';
import { openPrintableInvoice } from '../../lib/invoicePdf';
import { StatusBadge } from './AdminCharts';

interface AdminBookingsViewProps {
  onDataChanged: () => void;
}

const STATUS_OPTIONS: ('All' | BookingStatus)[] = [
  'All',
  'Pending',
  'Approved',
  'In Progress',
  'Waiting for Spare Parts',
  'Completed',
  'Cancelled',
];

const EDITABLE_STATUSES: BookingStatus[] = [
  'Pending',
  'Approved',
  'In Progress',
  'Waiting for Spare Parts',
  'Completed',
  'Cancelled',
];

export default function AdminBookingsView({
  onDataChanged,
}: AdminBookingsViewProps) {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [mechanics, setMechanics] = useState<MechanicRecord[]>([]);
  const [inventoryParts, setInventoryParts] = useState<InventoryPart[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [busyId, setBusyId] = useState<number | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(
    null
  );
  const [bookingPartsUsed, setBookingPartsUsed] = useState<
    {
      id: number;
      part_code: string;
      part_name: string;
      brand: string;
      quantity_used: number;
      unit_price: number;
    }[]
  >([]);
  const [editForm, setEditForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    customerAddress: '',
    bikeBrand: '',
    bikeModel: '',
    vehicleNumber: '',
    bikeType: '',
    manufacturingYear: '',
    kilometresDriven: '',
    additionalProblems: '',
    bookingDate: '',
    preferredTime: '',
    assignedMechanicId: '',
    status: 'Pending' as BookingStatus,
    finalPrice: '0',
    bay: '',
    notes: '',
    internalNotes: '',
    mechanicNote: '',
  });
  const [savingModal, setSavingModal] = useState(false);

  const [issuePartId, setIssuePartId] = useState('');
  const [issueQty, setIssueQty] = useState('1');
  const [issuingPart, setIssuingPart] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BookingRecord | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, mechs, inv] = await Promise.all([
        fetchAdminBookings({
          search: search.trim() || undefined,
          status: statusFilter,
        }),
        fetchAdminMechanics(),
        fetchAdminInventory(),
      ]);
      setBookings(list);
      setMechanics(mechs);
      setInventoryParts(inv.parts);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load bookings.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadBookings();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadBookings]);

  const openDetails = async (booking: BookingRecord) => {
    setSelectedBooking(booking);
    setEditForm({
      customerName: booking.customerName,
      phone: booking.phone,
      email: booking.email,
      customerAddress: booking.customerAddress || '',
      bikeBrand: booking.bikeBrand || '',
      bikeModel: booking.bikeModel,
      vehicleNumber: booking.vehicleNumber || '',
      bikeType: booking.bikeType,
      manufacturingYear: booking.manufacturingYear || '',
      kilometresDriven: booking.kilometresDriven || '',
      additionalProblems: booking.additionalProblems || '',
      bookingDate: booking.bookingDate,
      preferredTime: booking.preferredTime,
      assignedMechanicId: booking.assignedMechanicId
        ? String(booking.assignedMechanicId)
        : '',
      status: booking.status === 'Rejected' ? 'Cancelled' : booking.status,
      finalPrice: String(booking.finalPrice || booking.estimatedMinPrice || 0),
      bay: booking.bay || '',
      notes: booking.notes || '',
      internalNotes: booking.internalNotes || '',
      mechanicNote: booking.mechanicNote || '',
    });
    setIssuePartId(inventoryParts[0] ? String(inventoryParts[0].id) : '');
    setIssueQty('1');

    try {
      const detail = await fetchAdminBookingDetail(booking.id);
      setBookingPartsUsed(detail.partsUsed);
    } catch {
      setBookingPartsUsed([]);
    }
  };

  const handleQuickAction = async (
    booking: BookingRecord,
    nextStatus: BookingStatus
  ) => {
    setBusyId(booking.id);
    setError('');
    try {
      await updateAdminBooking(booking.id, { status: nextStatus });
      await loadBookings();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update booking.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveDetails = async () => {
    if (!selectedBooking) return;
    setSavingModal(true);
    setError('');
    try {
      const numericPrice = Number(editForm.finalPrice);
      await updateAdminBooking(selectedBooking.id, {
        customerName: editForm.customerName.trim(),
        phone: editForm.phone.trim(),
        email: editForm.email.trim(),
        customerAddress: editForm.customerAddress.trim(),
        bikeBrand: editForm.bikeBrand.trim(),
        bikeModel: editForm.bikeModel.trim(),
        vehicleNumber: editForm.vehicleNumber.trim().toUpperCase(),
        bikeType: editForm.bikeType.trim(),
        manufacturingYear: editForm.manufacturingYear.trim(),
        kilometresDriven: editForm.kilometresDriven.trim(),
        additionalProblems: editForm.additionalProblems.trim(),
        bookingDate: editForm.bookingDate,
        preferredTime: editForm.preferredTime,
        assignedMechanicId: editForm.assignedMechanicId
          ? Number(editForm.assignedMechanicId)
          : null,
        status: editForm.status,
        finalPrice: Number.isFinite(numericPrice) ? numericPrice : 0,
        bay: editForm.bay.trim(),
        notes: editForm.notes.trim(),
        internalNotes: editForm.internalNotes.trim(),
        mechanicNote: editForm.mechanicNote.trim(),
      });
      setSelectedBooking(null);
      await loadBookings();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save booking details.'
      );
    } finally {
      setSavingModal(false);
    }
  };

  const handleIssuePart = async () => {
    if (!selectedBooking || !issuePartId) return;
    setIssuingPart(true);
    setError('');
    try {
      await issuePartToBooking(selectedBooking.id, {
        partId: Number(issuePartId),
        quantity: Number(issueQty) || 1,
      });
      const detail = await fetchAdminBookingDetail(selectedBooking.id);
      setBookingPartsUsed(detail.partsUsed);
      await loadBookings();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to issue spare part.'
      );
    } finally {
      setIssuingPart(false);
    }
  };

  const handleGenerateInvoice = async (bookingId: number) => {
    try {
      const invoice = await fetchBookingInvoice(bookingId);
      openPrintableInvoice(invoice);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate invoice.'
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError('');
    try {
      await deleteAdminBooking(deleteTarget.id);
      setDeleteTarget(null);
      await loadBookings();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete booking.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Advanced Booking Management
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Inspect full customer &amp; bike records, assign mechanics, track
            spare parts, update progress, and generate PDF invoices.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, name, phone, bike, mechanic..."
              aria-label="Search bookings"
              className="w-full sm:w-72 min-h-[42px] pl-10 pr-3 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A] transition-colors"
            />
          </div>

          <div className="relative">
            <Filter
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'All' | BookingStatus)
              }
              aria-label="Filter bookings by status"
              className="w-full sm:w-52 min-h-[42px] pl-9 pr-4 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white focus:border-[#F05A1A] transition-colors"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  Status: {opt}
                </option>
              ))}
            </select>
          </div>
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

      {/* Bookings Table */}
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#141518] text-xs uppercase tracking-wider text-neutral-400">
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">
                  Booking ID
                </th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">
                  Customer Details
                </th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">
                  Vehicle Details
                </th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">
                  Service &amp; Mechanic
                </th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">
                  Cost &amp; Payment
                </th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">
                  Date &amp; Slot
                </th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">
                  Status
                </th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-neutral-400">
                    Loading bookings...
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-neutral-400">
                    No bookings match the current filter.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => {
                  const isBusy = busyId === b.id;
                  return (
                    <tr
                      key={b.id}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#F5A07A] whitespace-nowrap align-top">
                        <div>{b.bookingCode}</div>
                        {b.customerId && (
                          <div className="text-[11px] text-neutral-400">
                            Cust #{b.customerId}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <div className="font-semibold text-white">
                          {b.customerName}
                        </div>
                        <div className="text-xs font-mono text-neutral-300">
                          {b.phone}
                        </div>
                        <div className="text-xs text-neutral-400">
                          {b.email || 'No email'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <div className="font-medium text-white">
                          {b.bikeBrand ? `${b.bikeBrand} ` : ''}
                          {b.bikeModel}
                        </div>
                        <div className="text-xs font-mono text-[#F5A07A]">
                          {b.vehicleNumber || 'No Plate'}{' '}
                          {b.manufacturingYear ? `· ${b.manufacturingYear}` : ''}
                        </div>
                        <div className="text-xs text-neutral-400">
                          {b.bikeType}
                          {b.kilometresDriven ? ` · ${b.kilometresDriven}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <div className="font-medium text-neutral-100">
                          {b.serviceTitle}
                        </div>
                        <div className="text-xs text-neutral-400 mt-0.5 inline-flex items-center gap-1">
                          <UserCheck className="w-3 h-3 text-[#F05A1A]" aria-hidden="true" />
                          {b.assignedMechanicName || 'Unassigned'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono whitespace-nowrap align-top">
                        <div className="text-neutral-200">
                          Est: {formatRupees(b.estimatedMinPrice)}–
                          {formatRupees(b.estimatedMaxPrice)}
                        </div>
                        <div className="text-xs text-white font-semibold mt-0.5">
                          Final: {formatRupees(b.finalPrice || b.estimatedMinPrice)}
                        </div>
                        <div
                          className={`text-[11px] font-sans font-semibold mt-0.5 ${
                            b.paymentStatus === 'Paid'
                              ? 'text-emerald-400'
                              : b.paymentStatus === 'Partially Paid'
                                ? 'text-amber-300'
                                : 'text-neutral-400'
                          }`}
                        >
                          {b.paymentStatus}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <div className="font-mono text-neutral-200">
                          {b.bookingDate}
                        </div>
                        <div className="text-xs text-neutral-400">
                          {b.preferredTime}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right align-top">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void openDetails(b)}
                            title="View / Edit complete booking"
                            aria-label={`View details for ${b.bookingCode}`}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-200 transition-colors"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleGenerateInvoice(b.id)}
                            title="Generate PDF Service Invoice"
                            aria-label={`Generate invoice for ${b.bookingCode}`}
                            className="p-2 rounded-lg bg-white/5 hover:bg-[#F05A1A]/30 text-neutral-200 hover:text-[#F5A07A] transition-colors"
                          >
                            <FileText className="w-4 h-4" aria-hidden="true" />
                          </button>

                          {b.status === 'Pending' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickAction(b, 'Approved')}
                              title="Approve booking"
                              aria-label={`Approve ${b.bookingCode}`}
                              className="p-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/30 text-sky-300 transition-colors disabled:opacity-50"
                            >
                              <Check className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}

                          {(b.status === 'Approved' ||
                            b.status === 'Pending' ||
                            b.status === 'Waiting for Spare Parts') && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleQuickAction(b, 'In Progress')
                              }
                              title="Mark In Progress"
                              aria-label={`Start work on ${b.bookingCode}`}
                              className="p-2 rounded-lg bg-[#F05A1A]/15 hover:bg-[#F05A1A]/30 text-[#F5A07A] transition-colors disabled:opacity-50"
                            >
                              <Wrench className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}

                          {b.status !== 'Completed' &&
                            b.status !== 'Cancelled' &&
                            b.status !== 'Rejected' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleQuickAction(b, 'Completed')
                                }
                                title="Mark Completed"
                                aria-label={`Mark ${b.bookingCode} completed`}
                                className="p-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 transition-colors disabled:opacity-50"
                              >
                                <CheckCircle2
                                  className="w-4 h-4"
                                  aria-hidden="true"
                                />
                              </button>
                            )}

                          {b.status !== 'Cancelled' &&
                            b.status !== 'Rejected' &&
                            b.status !== 'Completed' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleQuickAction(b, 'Cancelled')
                                }
                                title="Cancel / Reject booking"
                                aria-label={`Cancel ${b.bookingCode}`}
                                className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 transition-colors disabled:opacity-50"
                              >
                                <XCircle
                                  className="w-4 h-4"
                                  aria-hidden="true"
                                />
                              </button>
                            )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setDeleteTarget(b)}
                            title="Delete booking"
                            aria-label={`Delete ${b.bookingCode}`}
                            className="p-2 rounded-lg bg-white/5 hover:bg-red-500/25 text-neutral-400 hover:text-red-300 transition-colors disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Booking Details & Edit Modal */}
      {selectedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Booking details for ${selectedBooking.bookingCode}`}
          onClick={() => setSelectedBooking(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl space-y-6"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <p className="font-mono text-xs font-semibold text-[#F5A07A]">
                  Booking {selectedBooking.bookingCode}
                  {selectedBooking.customerId
                    ? ` · Customer #${selectedBooking.customerId}`
                    : ''}
                  {` · Payment: ${selectedBooking.paymentStatus}`}
                </p>
                <h3 className="font-display text-xl font-extrabold text-white mt-0.5">
                  {selectedBooking.customerName} — {selectedBooking.serviceTitle}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleGenerateInvoice(selectedBooking.id)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-[#F05A1A]" aria-hidden="true" />
                  Invoice PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  aria-label="Close modal"
                  className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Customer Info */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#F5A07A]">
                Customer Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={editForm.customerName}
                    onChange={(e) =>
                      setEditForm({ ...editForm, customerName: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) =>
                      setEditForm({ ...editForm, phone: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) =>
                      setEditForm({ ...editForm, email: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    value={editForm.customerAddress}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        customerAddress: e.target.value,
                      })
                    }
                    placeholder="Customer street address"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>
            </div>

            {/* Vehicle Info */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#F5A07A]">
                Two-Wheeler Vehicle Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Bike Brand
                  </label>
                  <input
                    type="text"
                    value={editForm.bikeBrand}
                    onChange={(e) =>
                      setEditForm({ ...editForm, bikeBrand: e.target.value })
                    }
                    placeholder="Yamaha / Honda"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Bike Model
                  </label>
                  <input
                    type="text"
                    value={editForm.bikeModel}
                    onChange={(e) =>
                      setEditForm({ ...editForm, bikeModel: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Reg Number
                  </label>
                  <input
                    type="text"
                    value={editForm.vehicleNumber}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        vehicleNumber: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Bike Type
                  </label>
                  <input
                    type="text"
                    value={editForm.bikeType}
                    onChange={(e) =>
                      setEditForm({ ...editForm, bikeType: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Mfg Year
                  </label>
                  <input
                    type="text"
                    value={editForm.manufacturingYear}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        manufacturingYear: e.target.value,
                      })
                    }
                    placeholder="2022"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Km Driven
                  </label>
                  <input
                    type="text"
                    value={editForm.kilometresDriven}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        kilometresDriven: e.target.value,
                      })
                    }
                    placeholder="24,500 km"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>
            </div>

            {/* Service & Assignment Details */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#F5A07A]">
                Service Progress &amp; Workshop Assignment
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Booking Status
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        status: e.target.value as BookingStatus,
                      })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  >
                    {EDITABLE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Assigned Mechanic
                  </label>
                  <select
                    value={editForm.assignedMechanicId}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        assignedMechanicId: e.target.value,
                      })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  >
                    <option value="">Unassigned</option>
                    {mechanics
                      .filter((m) => m.isActive)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.availability})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Final Service Cost (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.finalPrice}
                    onChange={(e) =>
                      setEditForm({ ...editForm, finalPrice: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Assigned Bay
                  </label>
                  <input
                    type="text"
                    value={editForm.bay}
                    onChange={(e) =>
                      setEditForm({ ...editForm, bay: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Booking Date
                  </label>
                  <input
                    type="date"
                    value={editForm.bookingDate}
                    onChange={(e) =>
                      setEditForm({ ...editForm, bookingDate: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Preferred Time
                  </label>
                  <input
                    type="text"
                    value={editForm.preferredTime}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        preferredTime: e.target.value,
                      })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Additional Problems
                  </label>
                  <input
                    type="text"
                    value={editForm.additionalProblems}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        additionalProblems: e.target.value,
                      })
                    }
                    placeholder="Reported secondary issues"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Customer Description
                  </label>
                  <textarea
                    rows={2}
                    value={editForm.notes}
                    onChange={(e) =>
                      setEditForm({ ...editForm, notes: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A] resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Internal Workshop Notes (Admin only)
                  </label>
                  <textarea
                    rows={2}
                    value={editForm.internalNotes}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        internalNotes: e.target.value,
                      })
                    }
                    placeholder="Mechanic diagnostics, hidden notes..."
                    className="w-full px-3 py-2 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A] resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Public Tracker Update (Customer Track page)
                  </label>
                  <textarea
                    rows={2}
                    value={editForm.mechanicNote}
                    onChange={(e) =>
                      setEditForm({ ...editForm, mechanicNote: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A] resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Spare Parts Consumption Linked to Booking */}
            <div className="rounded-xl bg-[#111214] border border-white/10 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#F5A07A]">
                  Spare Parts Issued to This Job
                </h4>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={issuePartId}
                    onChange={(e) => setIssuePartId(e.target.value)}
                    className="min-h-[36px] px-2.5 rounded-lg bg-[#181A1E] border border-white/15 text-xs text-white"
                  >
                    {inventoryParts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.partCode} · {p.name} (Stock: {p.quantity})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={issueQty}
                    onChange={(e) => setIssueQty(e.target.value)}
                    className="w-16 min-h-[36px] px-2 rounded-lg bg-[#181A1E] border border-white/15 text-xs font-mono text-white"
                  />
                  <button
                    type="button"
                    disabled={issuingPart || !issuePartId}
                    onClick={() => void handleIssuePart()}
                    className="min-h-[36px] px-3 rounded-lg bg-[#F05A1A] hover:bg-[#D84B10] disabled:opacity-50 text-xs font-bold text-white inline-flex items-center gap-1.5"
                  >
                    <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    Issue Part
                  </button>
                </div>
              </div>

              {bookingPartsUsed.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  No inventory parts issued to this booking yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {bookingPartsUsed.map((pu) => (
                    <span
                      key={pu.id}
                      className="text-xs px-2.5 py-1 rounded-lg bg-[#181A1E] border border-white/10 text-neutral-200"
                    >
                      {pu.quantity_used}× {pu.part_name} (
                      {formatRupees(pu.unit_price)})
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-neutral-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingModal}
                onClick={handleSaveDetails}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] disabled:opacity-60 text-sm font-bold text-white transition-colors"
              >
                {savingModal ? 'Saving...' : 'Save Booking Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm booking deletion"
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl"
          >
            <h3 className="font-display text-lg font-extrabold text-white mb-2">
              Delete Booking {deleteTarget.bookingCode}?
            </h3>
            <p className="text-sm text-neutral-300 leading-relaxed mb-6">
              Are you sure you want to permanently delete the booking for{' '}
              <strong className="text-white">
                {deleteTarget.customerName}
              </strong>{' '}
              ({deleteTarget.bikeModel})? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-neutral-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={handleConfirmDelete}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-bold text-white disabled:opacity-60"
              >
                {busyId === deleteTarget.id ? 'Deleting...' : 'Delete Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
