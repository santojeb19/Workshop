import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Briefcase,
  History,
  Mail,
  Pencil,
  Phone,
  Plus,
  Power,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  formatRupees,
  type BookingRecord,
  type MechanicRecord,
} from '../../data/garageData';
import {
  createAdminMechanic,
  deleteAdminMechanic,
  fetchAdminMechanicHistory,
  fetchAdminMechanics,
  updateAdminMechanic,
} from '../../lib/api';
import { StatusBadge } from './AdminCharts';

interface AdminMechanicsViewProps {
  onDataChanged: () => void;
}

const AVAILABILITY_OPTIONS = ['Available', 'Busy', 'On Leave'];

export default function AdminMechanicsView({
  onDataChanged,
}: AdminMechanicsViewProps) {
  const [mechanics, setMechanics] = useState<MechanicRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MechanicRecord | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [experienceYears, setExperienceYears] = useState('3');
  const [availability, setAvailability] = useState('Available');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [saving, setSaving] = useState(false);

  const [historyData, setHistoryData] = useState<{
    mechanic: MechanicRecord;
    history: BookingRecord[];
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MechanicRecord | null>(null);

  const loadMechanics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminMechanics();
      setMechanics(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load mechanics.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMechanics();
  }, [loadMechanics]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setEmail('');
    setSpecialization('General Service & Brakes');
    setExperienceYears('3');
    setAvailability('Available');
    setProfilePhoto('');
    setModalOpen(true);
  };

  const openEdit = (m: MechanicRecord) => {
    setEditing(m);
    setName(m.name);
    setPhone(m.phone);
    setEmail(m.email);
    setSpecialization(m.specialization);
    setExperienceYears(String(m.experienceYears));
    setAvailability(m.availability === 'Inactive' ? 'Available' : m.availability);
    setProfilePhoto(m.profilePhoto || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        specialization: specialization.trim(),
        experienceYears: Number(experienceYears) || 1,
        availability,
        profilePhoto: profilePhoto.trim(),
      };
      if (editing) {
        await updateAdminMechanic(editing.id, payload);
      } else {
        await createAdminMechanic(payload);
      }
      setModalOpen(false);
      await loadMechanics();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save mechanic.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (m: MechanicRecord) => {
    setError('');
    try {
      await updateAdminMechanic(m.id, {
        isActive: !m.isActive,
        availability: !m.isActive ? 'Available' : 'Inactive',
      });
      await loadMechanics();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update mechanic status.'
      );
    }
  };

  const openHistory = async (id: number) => {
    try {
      const res = await fetchAdminMechanicHistory(id);
      setHistoryData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load service history.'
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError('');
    try {
      await deleteAdminMechanic(deleteTarget.id);
      setDeleteTarget(null);
      await loadMechanics();
      onDataChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete mechanic.'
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
            Mechanic Management
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Manage workshop technicians, specializations, live workload, and
            service history.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Mechanic
        </button>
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

      {loading ? (
        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-10 text-center text-neutral-400">
          Loading mechanics...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {mechanics.map((m) => (
            <article
              key={m.id}
              className={`rounded-2xl bg-[#181A1E] border p-6 flex flex-col justify-between transition-colors ${
                m.isActive
                  ? 'border-white/10 hover:border-[#F05A1A]/40'
                  : 'border-red-500/25 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    {m.profilePhoto ? (
                      <img
                        src={m.profilePhoto}
                        alt={m.name}
                        className="w-12 h-12 rounded-2xl object-cover border border-white/15"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-[#F05A1A]/15 border border-[#F05A1A]/30 text-[#F5A07A] flex items-center justify-center font-display font-extrabold text-base shrink-0">
                        {m.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">
                        {m.name}
                      </h3>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          !m.isActive
                            ? 'bg-red-500/15 text-red-300 border-red-500/30'
                            : m.availability === 'Available'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : m.availability === 'Busy'
                                ? 'bg-[#F05A1A]/15 text-[#F5A07A] border-[#F05A1A]/30'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {m.isActive ? m.availability : 'Deactivated'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(m)}
                      title={m.isActive ? 'Deactivate mechanic' : 'Activate mechanic'}
                      className={`p-2 rounded-lg transition-colors ${
                        m.isActive
                          ? 'bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300'
                          : 'bg-white/5 hover:bg-white/15 text-neutral-400'
                      }`}
                    >
                      <Power className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      aria-label={`Edit ${m.name}`}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-200"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(m)}
                      aria-label={`Delete ${m.name}`}
                      className="p-2 rounded-lg bg-white/5 hover:bg-red-500/25 text-neutral-400 hover:text-red-300"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-neutral-300 mb-5">
                  <p className="flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-[#F05A1A]" />
                    <span>
                      {m.specialization} ·{' '}
                      <strong className="text-white">
                        {m.experienceYears} yrs exp
                      </strong>
                    </span>
                  </p>
                  <p className="flex items-center gap-2 font-mono">
                    <Phone className="w-3.5 h-3.5 text-[#F05A1A]" />
                    <span>{m.phone}</span>
                  </p>
                  {m.email && (
                    <p className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#F05A1A]" />
                      <span className="truncate">{m.email}</span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#111214] border border-white/10 p-3 text-center mb-3">
                  <div>
                    <p className="text-[11px] text-neutral-400">Assigned</p>
                    <p className="font-mono text-base font-bold text-white">
                      {m.assignedCount ?? 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-neutral-400">Active</p>
                    <p className="font-mono text-base font-bold text-[#F5A07A]">
                      {m.activeCount ?? 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-neutral-400">Completed</p>
                    <p className="font-mono text-base font-bold text-emerald-400">
                      {m.completedCount ?? 0}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void openHistory(m.id)}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-200 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <History className="w-3.5 h-3.5 text-[#F05A1A]" />
                  View Workload &amp; History
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Mechanic Modal */}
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
                {editing ? `Edit ${editing.name}` : 'Add Workshop Mechanic'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Mechanic Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Specialization *
                  </label>
                  <input
                    type="text"
                    required
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Availability
                  </label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  >
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Photo URL
                  </label>
                  <input
                    type="text"
                    value={profilePhoto}
                    onChange={(e) => setProfilePhoto(e.target.value)}
                    placeholder="Optional URL"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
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
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save Mechanic' : 'Add Mechanic'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Workload & Service History Modal */}
      {historyData && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setHistoryData(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-[#F05A1A]" />
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {historyData.mechanic.name} — Service History
                  </h3>
                  <p className="text-xs text-neutral-400">
                    {historyData.mechanic.specialization} ·{' '}
                    {historyData.history.length} total assigned job(s)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryData(null)}
                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {historyData.history.length === 0 ? (
              <p className="text-sm text-neutral-400 py-4">
                No bookings assigned to this mechanic yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {historyData.history.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl bg-[#111214] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <p className="font-mono text-xs text-[#F5A07A]">
                        {b.bookingCode} · {b.bookingDate} · {b.preferredTime}
                      </p>
                      <p className="font-semibold text-white">
                        {b.serviceTitle} — {b.bikeModel} ({b.customerName})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-neutral-300">
                        {formatRupees(b.finalPrice || b.estimatedMinPrice)}
                      </span>
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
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
              Delete Mechanic {deleteTarget.name}?
            </h3>
            <p className="text-sm text-neutral-300 mb-6">
              Existing booking records will be preserved, and this mechanic
              account will be removed.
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
                disabled={saving}
                onClick={handleDelete}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-bold text-white"
              >
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
