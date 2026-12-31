import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogOut,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  changeAdminPassword,
  updateAdminProfile,
  type AdminUser,
} from '../../lib/api';

interface AdminProfileViewProps {
  adminUser: AdminUser;
  onAdminUpdated: (admin: AdminUser) => void;
  onLogout: () => void;
}

export default function AdminProfileView({
  adminUser,
  onAdminUpdated,
  onLogout,
}: AdminProfileViewProps) {
  const [fullName, setFullName] = useState(adminUser.fullName);
  const [mobile, setMobile] = useState(adminUser.mobile || '');
  const [address, setAddress] = useState(adminUser.address || '');
  const [profilePhoto, setProfilePhoto] = useState(adminUser.profilePhoto || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);
  const [passMsg, setPassMsg] = useState('');
  const [passError, setPassError] = useState('');

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    setProfileError('');
    try {
      const updated = await updateAdminProfile({
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        address: address.trim(),
        profilePhoto: profilePhoto.trim(),
      });
      onAdminUpdated(updated);
      setProfileMsg('Admin profile updated successfully.');
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Unable to update profile.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPassMsg('');
    setPassError('');
    if (newPassword.length < 6) {
      setPassError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('New passwords do not match.');
      return;
    }

    setSavingPass(true);
    try {
      await changeAdminPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPassMsg('Admin password changed successfully.');
    } catch (err) {
      setPassError(
        err instanceof Error ? err.message : 'Failed to change password.'
      );
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Admin Profile &amp; Security
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Manage authorized administrator details, profile photo, and security
            credentials.
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-sm font-bold text-red-200 inline-flex items-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>

      {/* Identity Summary Card */}
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        {profilePhoto ? (
          <img
            src={profilePhoto}
            alt={adminUser.fullName}
            className="w-16 h-16 rounded-2xl object-cover border border-white/15 shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-[#F05A1A]/15 border border-[#F05A1A]/30 text-[#F05A1A] flex items-center justify-center shrink-0">
            <User className="w-8 h-8" />
          </div>
        )}
        <div className="flex-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Authorized Workshop Administrator
          </div>
          <h3 className="font-display text-xl font-extrabold text-white">
            {adminUser.fullName}
          </h3>
          <p className="text-sm font-mono text-[#F5A07A]">{adminUser.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Details Form */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-[#181A1E] border border-white/10 p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-bold text-white">
            Profile Details
          </h3>

          {profileError && (
            <div className="rounded-xl bg-red-950/40 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}
          {profileMsg && (
            <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{profileMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Authorized Admin Email
            </label>
            <input
              type="email"
              value={adminUser.email}
              disabled
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214]/60 border border-white/10 text-sm font-mono text-neutral-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Admin Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Phone Number
            </label>
            <input
              type="text"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm font-mono text-white focus:border-[#F05A1A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Profile Photo URL
            </label>
            <input
              type="text"
              value={profilePhoto}
              onChange={(e) => setProfilePhoto(e.target.value)}
              placeholder="https://... or /src/assets/..."
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-sm font-bold text-white inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Updating...' : 'Update Profile'}
          </button>
        </form>

        {/* Change Password Form */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl bg-[#181A1E] border border-white/10 p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#F05A1A]" />
            Change Admin Password
          </h3>

          {passError && (
            <div className="rounded-xl bg-red-950/40 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{passError}</span>
            </div>
          )}
          {passMsg && (
            <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{passMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Current Password *
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              New Password *
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Confirm New Password *
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
            />
          </div>

          <button
            type="submit"
            disabled={savingPass}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-[#F05A1A] text-sm font-bold text-white transition-colors disabled:opacity-50"
          >
            {savingPass ? 'Updating Password...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
