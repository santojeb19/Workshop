import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  History,
  XCircle,
} from 'lucide-react';
import {
  fetchAdminNotifications,
  type ActivityLogItem,
  type NotificationItem,
} from '../../lib/api';

interface AdminNotificationsViewProps {
  refreshToken: number;
  onNavigateTab: (tab: string) => void;
}

export default function AdminNotificationsView({
  refreshToken,
  onNavigateTab,
}: AdminNotificationsViewProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchAdminNotifications()
      .then((res) => {
        if (!active) return;
        setNotifications(res.notifications);
        setActivityLogs(res.activityLogs);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load notifications.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshToken]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'low_inventory':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case 'cancellation':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'payment_received':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'unpaid_invoice':
        return <CreditCard className="w-4 h-4 text-amber-400" />;
      case 'upcoming_appointment':
        return <Calendar className="w-4 h-4 text-sky-400" />;
      default:
        return <ClipboardList className="w-4 h-4 text-[#F05A1A]" />;
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-10 text-center text-neutral-400">
        Loading alerts &amp; activity logs...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-white">
          Notifications &amp; Activity History
        </h2>
        <p className="text-sm text-neutral-400 mt-0.5">
          Real-time alerts for pending bookings, cancellations, low stock,
          invoices, and an audit trail of admin actions.
        </p>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Alerts */}
        <div className="lg:col-span-6 rounded-2xl bg-[#181A1E] border border-white/10 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#F05A1A]" />
              Workshop Alerts ({notifications.length})
            </h3>
          </div>

          {notifications.length === 0 ? (
            <p className="text-sm text-neutral-400 py-6 text-center">
              All clear! No urgent notifications right now.
            </p>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl bg-[#111214] border border-white/10 p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#181A1E] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                      {getIcon(n.type)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{n.title}</p>
                      <p className="text-xs text-neutral-300 mt-0.5 leading-relaxed">
                        {n.message}
                      </p>
                      <p className="text-[11px] font-mono text-neutral-500 mt-1">
                        {n.timestamp.slice(0, 16).replace('T', ' ')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(n.targetTab)}
                    className="shrink-0 text-xs font-semibold text-[#F5A07A] hover:text-[#F05A1A]"
                  >
                    Open &rarr;
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Admin Activity Audit Log */}
        <div className="lg:col-span-6 rounded-2xl bg-[#181A1E] border border-white/10 p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-[#F05A1A]" />
            Admin Activity History
          </h3>

          {activityLogs.length === 0 ? (
            <p className="text-sm text-neutral-400 py-6 text-center">
              Administrative actions will appear here automatically.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {activityLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-[#111214] border border-white/10 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-[#F5A07A]">
                      {log.action}
                    </span>
                    <span className="font-mono text-neutral-500">
                      {new Date(log.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <p className="text-neutral-200">{log.details}</p>
                  <p className="text-neutral-500 mt-1">
                    By {log.adminName} ({log.adminEmail})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
