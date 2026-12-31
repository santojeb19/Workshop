import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Clock,
  Pencil,
  Plus,
  Power,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatRupees,
  type BikeCategory,
  type ServiceItem,
} from '../../data/garageData';
import {
  createAdminService,
  deleteAdminService,
  fetchAdminServices,
  updateAdminService,
} from '../../lib/api';

interface AdminServicesViewProps {
  onServicesUpdated: () => void;
}

const ICON_OPTIONS: { value: ServiceItem['iconName']; label: string }[] = [
  { value: 'settings', label: 'Engine / Gear' },
  { value: 'droplets', label: 'Oil / Fluid' },
  { value: 'disc', label: 'Brake Disc' },
  { value: 'zap', label: 'Electrical' },
  { value: 'wrench', label: 'General Wrench' },
  { value: 'circle-dot', label: 'Tyre / Wheel' },
];

const CATEGORY_OPTIONS = [
  'Periodic Maintenance',
  'Engine & Mechanical',
  'Fluid & Lubrication',
  'Brakes & Safety',
  'Electrical & Battery',
  'Tyres & Wheels',
];

export default function AdminServicesView({
  onServicesUpdated,
}: AdminServicesViewProps) {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(
    null
  );
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Periodic Maintenance');
  const [shortDescription, setShortDescription] = useState('');
  const [scooterPrice, setScooterPrice] = useState('499');
  const [motorcyclePrice, setMotorcyclePrice] = useState('599');
  const [duration, setDuration] = useState('1 – 2 hrs');
  const [imageUrl, setImageUrl] = useState(
    '/src/assets/images/hero_bike_workshop.jpg'
  );
  const [categories, setCategories] = useState<BikeCategory[]>([
    'scooter',
    'motorcycle',
  ]);
  const [includesText, setIncludesText] = useState('');
  const [requiredPartsText, setRequiredPartsText] = useState('');
  const [iconName, setIconName] = useState<ServiceItem['iconName']>('wrench');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminServices();
      setServices(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load services.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const openCreateModal = () => {
    setEditingService(null);
    setTitle('');
    setCategory('Periodic Maintenance');
    setShortDescription('');
    setScooterPrice('499');
    setMotorcyclePrice('599');
    setDuration('1 – 2 hrs');
    setImageUrl('/src/assets/images/hero_bike_workshop.jpg');
    setCategories(['scooter', 'motorcycle']);
    setIncludesText(
      'Genuine OEM spare check\nSafety & fluid inspection\nRoad test before delivery'
    );
    setRequiredPartsText('4T Synthetic Engine Oil 10W-40\nOEM Oil Filter');
    setIconName('wrench');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (svc: ServiceItem) => {
    setEditingService(svc);
    setTitle(svc.title);
    setCategory(svc.category || 'Periodic Maintenance');
    setShortDescription(svc.shortDescription);
    setScooterPrice(String(svc.startingPriceScooter));
    setMotorcyclePrice(String(svc.startingPriceMotorcycle));
    setDuration(svc.duration);
    setImageUrl(svc.imageUrl || '/src/assets/images/hero_bike_workshop.jpg');
    setCategories(svc.categories);
    setIncludesText(svc.includes.join('\n'));
    setRequiredPartsText((svc.requiredParts || []).join('\n'));
    setIconName(svc.iconName);
    setIsActive(svc.isActive !== false);
    setModalOpen(true);
  };

  const toggleCategory = (cat: BikeCategory) => {
    setCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((c) => c !== cat) : prev;
      }
      return [...prev, cat];
    });
  };

  const handleToggleAvailability = async (svc: ServiceItem) => {
    setError('');
    try {
      await updateAdminService(svc.id, { isActive: svc.isActive === false });
      await loadServices();
      onServicesUpdated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to change availability.'
      );
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const payload = {
      title: title.trim(),
      category: category.trim(),
      shortDescription: shortDescription.trim(),
      startingPriceScooter: Number(scooterPrice),
      startingPriceMotorcycle: Number(motorcyclePrice),
      duration: duration.trim(),
      imageUrl: imageUrl.trim(),
      categories,
      includes: includesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      requiredParts: requiredPartsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      iconName,
      isActive,
    };

    setSaving(true);
    try {
      if (editingService) {
        await updateAdminService(editingService.id, payload);
      } else {
        await createAdminService(payload);
      }
      setModalOpen(false);
      await loadServices();
      onServicesUpdated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save bike service.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError('');
    try {
      await deleteAdminService(deleteTarget.id);
      setDeleteTarget(null);
      await loadServices();
      onServicesUpdated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete bike service.'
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
            Service Management
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Add, edit, activate/deactivate, or delete workshop services. Active
            changes reflect live on the customer website.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add New Service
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
          Loading workshop services...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {services.map((svc) => {
            const active = svc.isActive !== false;
            return (
              <article
                key={svc.id}
                className={`rounded-2xl bg-[#181A1E] border overflow-hidden flex flex-col justify-between transition-colors ${
                  active
                    ? 'border-white/10 hover:border-white/25'
                    : 'border-red-500/25 opacity-75'
                }`}
              >
                <div>
                  <div className="relative h-36 bg-[#111214]">
                    <img
                      src={
                        svc.imageUrl ||
                        '/src/assets/images/hero_bike_workshop.jpg'
                      }
                      alt={svc.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181A1E] via-black/30 to-transparent" />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-black/70 text-[#F5A07A] border border-white/10">
                        {svc.id}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                          active
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-red-500/20 text-red-300 border border-red-500/30'
                        }`}
                      >
                        {active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F5A07A]">
                          {svc.category || 'Periodic Maintenance'}
                        </p>
                        <h3 className="font-display text-lg font-bold text-white">
                          {svc.title}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-xs text-neutral-400 mt-0.5">
                          <Clock
                            className="w-3.5 h-3.5 text-[#F05A1A]"
                            aria-hidden="true"
                          />
                          {svc.duration}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleToggleAvailability(svc)}
                          title={active ? 'Deactivate service' : 'Activate service'}
                          aria-label={
                            active
                              ? `Deactivate ${svc.title}`
                              : `Activate ${svc.title}`
                          }
                          className={`p-2 rounded-lg transition-colors ${
                            active
                              ? 'bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300'
                              : 'bg-white/5 hover:bg-white/15 text-neutral-400'
                          }`}
                        >
                          <Power className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(svc)}
                          aria-label={`Edit ${svc.title}`}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-neutral-200 transition-colors"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(svc)}
                          aria-label={`Delete ${svc.title}`}
                          className="p-2 rounded-lg bg-white/5 hover:bg-red-500/25 text-neutral-400 hover:text-red-300 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-neutral-300 leading-relaxed mb-3">
                      {svc.shortDescription}
                    </p>

                    {svc.requiredParts && svc.requiredParts.length > 0 && (
                      <div className="mb-3">
                        <p className="text-[11px] font-semibold text-neutral-400 mb-1">
                          Required Spare Parts:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {svc.requiredParts.map((part) => (
                            <span
                              key={part}
                              className="text-[11px] px-2 py-0.5 rounded-md bg-[#111214] border border-white/10 text-neutral-300"
                            >
                              {part}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-white/10 grid grid-cols-2 gap-3 text-sm bg-[#141518]/60">
                  <div>
                    <p className="text-xs text-neutral-400">Scooter Price</p>
                    <p className="font-mono font-bold text-white mt-0.5">
                      {formatRupees(svc.startingPriceScooter)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400">Motorcycle Price</p>
                    <p className="font-mono font-bold text-[#F5A07A] mt-0.5">
                      {formatRupees(svc.startingPriceMotorcycle)}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingService ? 'Edit service' : 'Add new service'}
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
              <h3 className="font-display text-xl font-extrabold text-white">
                {editingService
                  ? `Edit ${editingService.title}`
                  : 'Add Bike Service'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Service Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Chain & Sprocket Replacement"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Service Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  Service Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Scooter Price (₹) *
                  </label>
                  <input
                    type="number"
                    min={50}
                    required
                    value={scooterPrice}
                    onChange={(e) => setScooterPrice(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Motorcycle Price (₹) *
                  </label>
                  <input
                    type="number"
                    min={50}
                    required
                    value={motorcyclePrice}
                    onChange={(e) => setMotorcyclePrice(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Est. Completion Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Service Image URL
                  </label>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Icon Style
                  </label>
                  <select
                    value={iconName}
                    onChange={(e) =>
                      setIconName(e.target.value as ServiceItem['iconName'])
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Included Checklist (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={includesText}
                    onChange={(e) => setIncludesText(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A] resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Required Spare Parts (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={requiredPartsText}
                    onChange={(e) => setRequiredPartsText(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A] resize-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-4">
                  {(['scooter', 'motorcycle'] as const).map((cat) => (
                    <label
                      key={cat}
                      className="inline-flex items-center gap-2 text-sm text-neutral-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={categories.includes(cat)}
                        onChange={() => toggleCategory(cat)}
                        className="accent-[#F05A1A] w-4 h-4"
                      />
                      <span className="capitalize">{cat}</span>
                    </label>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 text-sm text-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#F05A1A] w-4 h-4"
                  />
                  <span>Active on Customer Website</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-neutral-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] disabled:opacity-60 text-sm font-bold text-white"
                >
                  {saving
                    ? 'Saving...'
                    : editingService
                      ? 'Update Service'
                      : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm service deletion"
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#181A1E] border border-white/15 p-6 shadow-2xl"
          >
            <h3 className="font-display text-lg font-extrabold text-white mb-2">
              Delete “{deleteTarget.title}”?
            </h3>
            <p className="text-sm text-neutral-300 leading-relaxed mb-6">
              This service will be removed from the workshop catalogue and the
              customer website immediately.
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
                className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-bold text-white disabled:opacity-60"
              >
                {saving ? 'Deleting...' : 'Delete Service'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
