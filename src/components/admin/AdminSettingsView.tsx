import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Save } from 'lucide-react';
import type { WorkshopSettings } from '../../data/garageData';
import { fetchAdminSettings, updateAdminSettings } from '../../lib/api';

interface AdminSettingsViewProps {
  onSettingsUpdated: (settings: WorkshopSettings) => void;
}

export default function AdminSettingsView({
  onSettingsUpdated,
}: AdminSettingsViewProps) {
  const [settings, setSettings] = useState<WorkshopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAdminSettings()
      .then((res) => {
        if (active) setSettings(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load settings.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError('');
    setSavedNotice(false);
    try {
      const updated = await updateAdminSettings(settings);
      setSettings(updated);
      onSettingsUpdated(updated);
      setSavedNotice(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save workshop settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-10 text-center text-neutral-400">
        Loading website settings...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-white">
          Website Settings
        </h2>
        <p className="text-sm text-neutral-400 mt-0.5">
          Update Pearl City Bike Care workshop details, contact phone, WhatsApp
          number, and address shown across the website.
        </p>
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

      {savedNotice && (
        <div
          role="status"
          className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Website settings saved and synced!</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#181A1E] border border-white/10 p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Workshop Brand Name
            </label>
            <input
              type="text"
              required
              value={settings.name}
              onChange={(e) =>
                setSettings({ ...settings, name: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Tagline
            </label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) =>
                setSettings({ ...settings, tagline: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Hero Pitch Description
          </label>
          <textarea
            rows={2}
            value={settings.heroPitch}
            onChange={(e) =>
              setSettings({ ...settings, heroPitch: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Display Phone
            </label>
            <input
              type="text"
              required
              value={settings.phoneDisplay}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  phoneDisplay: e.target.value,
                  phoneHref: e.target.value.replace(/\s+/g, ''),
                })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              WhatsApp Number (digits)
            </label>
            <input
              type="text"
              required
              value={settings.whatsappNumber}
              onChange={(e) =>
                setSettings({ ...settings, whatsappNumber: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Workshop Email
            </label>
            <input
              type="email"
              required
              value={settings.email}
              onChange={(e) =>
                setSettings({ ...settings, email: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Address Line 1
            </label>
            <input
              type="text"
              value={settings.addressLine1}
              onChange={(e) =>
                setSettings({ ...settings, addressLine1: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Address Line 2
            </label>
            <input
              type="text"
              value={settings.addressLine2}
              onChange={(e) =>
                setSettings({ ...settings, addressLine2: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Saving Settings...' : 'Save Website Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
