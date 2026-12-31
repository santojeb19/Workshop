import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { adminLogin, fetchAdminMe, type AdminUser } from '../../lib/api';

interface AdminLoginPageProps {
  onLoginSuccess: (admin: AdminUser) => void;
}

export default function AdminLoginPage({ onLoginSuccess }: AdminLoginPageProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchAdminMe()
      .then((admin) => {
        if (!active) return;
        onLoginSuccess(admin);
        navigate('/admin/dashboard', { replace: true });
      })
      .catch(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [navigate, onLoginSuccess]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError('Please enter a valid admin email address.');
      return;
    }
    if (!password) {
      setError('Please enter your admin password.');
      return;
    }

    setSubmitting(true);
    try {
      const admin = await adminLogin(trimmedEmail, password);
      onLoginSuccess(admin);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Invalid admin credentials. Access denied.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#111214] text-white flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-neutral-300 text-sm">
          <Wrench className="w-5 h-5 text-[#F05A1A] animate-spin" aria-hidden="true" />
          <span>Verifying workshop admin session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111214] text-white flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#F05A1A]" aria-hidden="true" />
          <span>Back to Pearl City Bike Care</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-white/5 border border-white/10 text-neutral-300">
          <ShieldCheck className="w-3.5 h-3.5 text-[#F05A1A]" aria-hidden="true" />
          Protected Admin Portal
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-md rounded-2xl bg-[#181A1E] border border-white/10 p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-[#F05A1A]/15 border border-[#F05A1A]/30 text-[#F05A1A] flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A]">
                Pearl City Bike Care
              </p>
              <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
                Admin Sign In
              </h1>
            </div>
          </div>

          <p className="text-sm text-neutral-400 leading-relaxed mb-6">
            Restricted to the authorized Pearl City Bike Care administrator
            account. Credentials are verified server-side before granting
            dashboard access.
          </p>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-red-950/50 border border-red-500/40 px-4 py-3 text-sm text-red-200 flex items-start gap-2.5"
            >
              <AlertCircle
                className="w-4 h-4 text-red-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-neutral-200 mb-1.5"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter authorized admin email"
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#111214] border border-white/15 text-white placeholder:text-neutral-500 text-base focus:border-[#F05A1A] transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-neutral-200 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full min-h-[48px] pl-10 pr-11 rounded-xl bg-[#111214] border border-white/15 text-white placeholder:text-neutral-500 text-base focus:border-[#F05A1A] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-neutral-400 hover:text-white inline-flex items-center justify-center transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[50px] px-6 py-3 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] disabled:opacity-60 text-white text-base font-bold transition-colors"
            >
              {submitting ? 'Authenticating...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </main>

      <footer className="text-center text-xs text-neutral-500 py-3">
        Pearl City Bike Care · Workshop Management System
      </footer>
    </div>
  );
}
