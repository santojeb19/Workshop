import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Bell,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  ExternalLink,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  RefreshCw,
  Settings,
  Shield,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { formatRupees, type WorkshopSettings } from '../../data/garageData';
import {
  adminLogout,
  fetchAdminDashboard,
  fetchAdminMe,
  type AdminUser,
  type DashboardStatsResponse,
} from '../../lib/api';
import AdminBookingsView from './AdminBookingsView';
import {
  BookingStatusChart,
  MonthlyRevenueChart,
  ServicePopularityChart,
  StatusBadge,
  WeeklyBookingChart,
} from './AdminCharts';
import AdminCustomersView from './AdminCustomersView';
import AdminExpensesView from './AdminExpensesView';
import AdminInventoryView from './AdminInventoryView';
import AdminMechanicsView from './AdminMechanicsView';
import AdminNotificationsView from './AdminNotificationsView';
import AdminPaymentsView from './AdminPaymentsView';
import AdminProfileView from './AdminProfileView';
import AdminReportsView from './AdminReportsView';
import AdminScheduleView from './AdminScheduleView';
import AdminServicesView from './AdminServicesView';
import AdminSettingsView from './AdminSettingsView';

type AdminTab =
  | 'dashboard'
  | 'bookings'
  | 'mechanics'
  | 'inventory'
  | 'customers'
  | 'payments'
  | 'expenses'
  | 'services'
  | 'schedule'
  | 'reports'
  | 'notifications'
  | 'profile'
  | 'settings';

interface AdminDashboardProps {
  adminUser: AdminUser | null;
  onAdminUserChange: (admin: AdminUser | null) => void;
  onServicesUpdated: () => void;
  onSettingsUpdated: (settings: WorkshopSettings) => void;
}

const SIDEBAR_ITEMS: {
  id: AdminTab;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'bookings', label: 'Manage Bookings', icon: ClipboardList },
  { id: 'mechanics', label: 'Mechanics', icon: UserCheck },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'payments', label: 'Payments & Billing', icon: CreditCard },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'services', label: 'Manage Services', icon: Wrench },
  { id: 'schedule', label: 'Workshop Schedule', icon: Calendar },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Admin Profile', icon: Shield },
  { id: 'settings', label: 'Website Settings', icon: Settings },
];

export default function AdminDashboard({
  adminUser,
  onAdminUserChange,
  onServicesUpdated,
  onSettingsUpdated,
}: AdminDashboardProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [verifyingAuth, setVerifyingAuth] = useState(!adminUser);
  const [dashboard, setDashboard] = useState<DashboardStatsResponse | null>(
    null
  );
  const [loadingDash, setLoadingDash] = useState(false);
  const [dashError, setDashError] = useState('');
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    let active = true;
    fetchAdminMe()
      .then((user) => {
        if (!active) return;
        onAdminUserChange(user);
        setVerifyingAuth(false);
      })
      .catch(() => {
        if (!active) return;
        onAdminUserChange(null);
        setVerifyingAuth(false);
        navigate('/admin', { replace: true });
      });
    return () => {
      active = false;
    };
  }, [navigate, onAdminUserChange]);

  const loadDashboard = useCallback(async () => {
    setLoadingDash(true);
    setDashError('');
    try {
      const res = await fetchAdminDashboard();
      setDashboard(res);
    } catch (err) {
      setDashError(
        err instanceof Error ? err.message : 'Failed to load dashboard stats.'
      );
    } finally {
      setLoadingDash(false);
    }
  }, []);

  useEffect(() => {
    if (!verifyingAuth && adminUser) {
      void loadDashboard();
    }
  }, [verifyingAuth, adminUser, refreshToken, loadDashboard]);

  const handleDataChanged = () => {
    setRefreshToken((prev) => prev + 1);
  };

  const handleLogout = async () => {
    try {
      await adminLogout();
    } catch {
      // Ignore network errors on logout
    }
    onAdminUserChange(null);
    navigate('/admin', { replace: true });
  };

  if (verifyingAuth || !adminUser) {
    return (
      <div className="min-h-screen bg-[#111214] text-white flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-neutral-300 text-sm">
          <Wrench className="w-5 h-5 text-[#F05A1A] animate-spin" aria-hidden="true" />
          <span>Checking admin authorization...</span>
        </div>
      </div>
    );
  }

  const s = dashboard?.stats;
  const statCards = s
    ? [
        {
          label: 'Total Bookings',
          value: String(s.totalBookings),
          icon: ClipboardList,
          accent: 'text-white',
        },
        {
          label: "Today's Bookings",
          value: String(s.todaysBookings),
          icon: Calendar,
          accent: 'text-[#F5A07A]',
        },
        {
          label: 'Pending Bookings',
          value: String(s.pendingBookings),
          icon: Clock,
          accent: 'text-amber-400',
        },
        {
          label: 'Approved Bookings',
          value: String(s.approvedBookings),
          icon: CalendarCheck,
          accent: 'text-sky-400',
        },
        {
          label: 'In Progress Services',
          value: String(s.inProgressServices),
          icon: Wrench,
          accent: 'text-[#F05A1A]',
        },
        {
          label: 'Completed Services',
          value: String(s.completedServices),
          icon: CheckCircle2,
          accent: 'text-emerald-400',
        },
        {
          label: 'Cancelled Bookings',
          value: String(s.cancelledBookings),
          icon: XCircle,
          accent: 'text-red-400',
        },
        {
          label: 'Total Customers',
          value: String(s.totalCustomers),
          icon: Users,
          accent: 'text-violet-400',
        },
        {
          label: 'Total Mechanics',
          value: `${s.activeMechanics}/${s.totalMechanics}`,
          icon: UserCheck,
          accent: 'text-cyan-400',
        },
        {
          label: 'Total Revenue',
          value: formatRupees(s.totalRevenue),
          icon: IndianRupee,
          accent: 'text-emerald-400',
        },
        {
          label: 'Pending Payments',
          value: formatRupees(s.pendingPayments),
          icon: CreditCard,
          accent: 'text-amber-300',
        },
        {
          label: 'Monthly Expenses',
          value: formatRupees(s.monthlyExpenses),
          icon: TrendingDown,
          accent: 'text-red-300',
        },
        {
          label: 'Net Profit',
          value: formatRupees(s.netProfit),
          icon: TrendingUp,
          accent: s.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400',
        },
      ]
    : [];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F05A1A] text-white flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-sm text-white truncate">
              Pearl City Bike Care
            </p>
            <p className="text-[11px] text-[#F5A07A] font-medium">
              Workshop Management
            </p>
          </div>
        </div>
      </div>

      <nav
        aria-label="Admin dashboard sections"
        className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto"
      >
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badge =
            item.id === 'inventory' && s && s.lowStockCount > 0
              ? s.lowStockCount
              : item.id === 'bookings' && s && s.pendingBookings > 0
                ? s.pendingBookings
                : null;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-all ${
                isActive
                  ? 'bg-[#F05A1A] text-white shadow-md shadow-[#F05A1A]/20'
                  : 'text-neutral-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {badge !== null && (
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded-md ${
                    isActive
                      ? 'bg-black/25 text-white'
                      : 'bg-[#F05A1A]/20 text-[#F5A07A]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-red-300 hover:bg-red-500/15 hover:text-red-200 flex items-center gap-2.5 transition-colors mt-2"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </nav>

      <div className="p-3.5 border-t border-white/10 space-y-2.5">
        <div className="rounded-xl bg-[#111214] border border-white/10 px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-neutral-500">
            Authorized Admin
          </p>
          <p className="text-xs font-semibold text-white truncate">
            {adminUser.fullName}
          </p>
          <p className="text-[11px] text-neutral-400 truncate">
            {adminUser.email}
          </p>
        </div>

        <Link
          to="/"
          className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-200 flex items-center justify-center gap-2 transition-colors"
        >
          <span>View Customer Site</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#111214] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#141518] border-r border-white/10 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] bg-[#141518] border-r border-white/10 h-full relative"
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close admin sidebar"
              className="absolute top-3.5 right-3 p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#141518]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-2 rounded-xl text-neutral-200 hover:bg-white/10"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-white">
              {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {s && s.lowStockCount > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>{s.lowStockCount} Low Stock</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDataChanged}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingDash ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-semibold text-red-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {dashError && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3 text-sm text-red-200 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{dashError}</span>
                </div>
              )}

              {/* 13 Real-Time Workshop KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {statCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <article
                      key={card.label}
                      className="rounded-2xl bg-[#181A1E] border border-white/10 p-4 hover:border-[#F05A1A]/40 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          {card.label}
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-[#111214] border border-white/10 flex items-center justify-center">
                          <Icon
                            className={`w-4 h-4 ${card.accent}`}
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                      <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
                        {card.value}
                      </p>
                    </article>
                  );
                })}
              </div>

              {/* Charts Row 1 */}
              {dashboard && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7">
                    <MonthlyRevenueChart data={dashboard.monthlyRevenue} />
                  </div>
                  <div className="lg:col-span-5">
                    <BookingStatusChart
                      data={dashboard.bookingsByStatus}
                      total={dashboard.stats.totalBookings}
                    />
                  </div>
                </div>
              )}

              {/* Charts Row 2 */}
              {dashboard && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-6">
                    <WeeklyBookingChart data={dashboard.weeklyBookings} />
                  </div>
                  <div className="lg:col-span-6">
                    <ServicePopularityChart data={dashboard.servicePopularity} />
                  </div>
                </div>
              )}

              {/* Today's Workshop Schedule + Latest Customer Registrations */}
              {dashboard && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 rounded-2xl bg-[#181A1E] border border-white/10 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="font-display text-lg font-bold text-white">
                          Today&apos;s Workshop Schedule
                        </h2>
                        <p className="text-xs text-neutral-400">
                          Active appointments for{' '}
                          {new Date().toISOString().slice(0, 10)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('schedule')}
                        className="text-xs font-semibold text-[#F5A07A] hover:text-[#F05A1A]"
                      >
                        Full Calendar &rarr;
                      </button>
                    </div>
                    {dashboard.todaysSchedule.length === 0 ? (
                      <p className="text-sm text-neutral-400 py-4">
                        No active appointments scheduled for today.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {dashboard.todaysSchedule.map((b) => (
                          <div
                            key={b.id}
                            className="rounded-xl bg-[#111214] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-mono font-bold text-[#F5A07A] mr-2">
                                {b.bookingCode}
                              </span>
                              <span className="font-semibold text-white">
                                {b.customerName} — {b.bikeModel}
                              </span>
                              <p className="text-neutral-400 mt-0.5">
                                {b.preferredTime} · {b.serviceTitle} ·{' '}
                                {b.assignedMechanicName || 'Unassigned'}
                              </p>
                            </div>
                            <StatusBadge status={b.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5 rounded-2xl bg-[#181A1E] border border-white/10 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="font-display text-lg font-bold text-white">
                          Latest Customer Registrations
                        </h2>
                        <p className="text-xs text-neutral-400">
                          Most recently registered riders
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('customers')}
                        className="text-xs font-semibold text-[#F5A07A] hover:text-[#F05A1A]"
                      >
                        All Riders &rarr;
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {dashboard.latestCustomers.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-xl bg-[#111214] border border-white/10 p-3 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-white truncate">
                              {c.fullName}
                            </p>
                            <p className="text-neutral-400 truncate">
                              {c.email}
                            </p>
                          </div>
                          <div className="text-right font-mono shrink-0">
                            <p className="text-neutral-300">{c.mobile}</p>
                            <p className="text-[10px] text-neutral-500">
                              {c.createdAt.slice(0, 10)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Recent Booking Activity */}
              {dashboard && (
                <div className="rounded-2xl bg-[#181A1E] border border-white/10 overflow-hidden">
                  <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-white">
                        Recent Booking Activity
                      </h2>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        Synced live with customer bookings &amp; Track page
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('bookings')}
                      className="text-xs font-semibold text-[#F5A07A] hover:text-[#F05A1A] transition-colors"
                    >
                      Manage All &rarr;
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-white/10 bg-[#141518] text-xs uppercase tracking-wider text-neutral-400">
                          <th className="py-3 px-4 font-semibold">Booking ID</th>
                          <th className="py-3 px-4 font-semibold">Customer</th>
                          <th className="py-3 px-4 font-semibold">Bike</th>
                          <th className="py-3 px-4 font-semibold">Service</th>
                          <th className="py-3 px-4 font-semibold">Mechanic</th>
                          <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {dashboard.recentBookings.map((b) => (
                          <tr
                            key={b.id}
                            className="hover:bg-white/[0.03] transition-colors"
                          >
                            <td className="py-3 px-4 font-mono text-[#F5A07A]">
                              {b.bookingCode}
                            </td>
                            <td className="py-3 px-4 text-white font-medium">
                              <div>{b.customerName}</div>
                              <div className="text-xs font-mono text-neutral-400">
                                {b.phone}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-neutral-300">
                              {b.bikeModel}
                            </td>
                            <td className="py-3 px-4 text-neutral-200">
                              {b.serviceTitle}
                            </td>
                            <td className="py-3 px-4 text-neutral-300">
                              {b.assignedMechanicName || 'Unassigned'}
                            </td>
                            <td className="py-3 px-4 text-neutral-300 whitespace-nowrap">
                              {b.bookingDate} · {b.preferredTime}
                            </td>
                            <td className="py-3 px-4">
                              <StatusBadge status={b.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'bookings' && (
            <AdminBookingsView onDataChanged={handleDataChanged} />
          )}
          {activeTab === 'mechanics' && (
            <AdminMechanicsView onDataChanged={handleDataChanged} />
          )}
          {activeTab === 'inventory' && (
            <AdminInventoryView onDataChanged={handleDataChanged} />
          )}
          {activeTab === 'customers' && <AdminCustomersView />}
          {activeTab === 'payments' && (
            <AdminPaymentsView onDataChanged={handleDataChanged} />
          )}
          {activeTab === 'expenses' && (
            <AdminExpensesView onDataChanged={handleDataChanged} />
          )}
          {activeTab === 'services' && (
            <AdminServicesView
              onServicesUpdated={() => {
                onServicesUpdated();
                handleDataChanged();
              }}
            />
          )}
          {activeTab === 'schedule' && <AdminScheduleView />}
          {activeTab === 'reports' && (
            <AdminReportsView refreshToken={refreshToken} />
          )}
          {activeTab === 'notifications' && (
            <AdminNotificationsView
              refreshToken={refreshToken}
              onNavigateTab={(tab) => setActiveTab(tab as AdminTab)}
            />
          )}
          {activeTab === 'profile' && (
            <AdminProfileView
              adminUser={adminUser}
              onAdminUpdated={onAdminUserChange}
              onLogout={handleLogout}
            />
          )}
          {activeTab === 'settings' && (
            <AdminSettingsView onSettingsUpdated={onSettingsUpdated} />
          )}
        </main>
      </div>
    </div>
  );
}
