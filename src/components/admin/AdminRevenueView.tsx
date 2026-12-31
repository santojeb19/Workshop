import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  IndianRupee,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { formatRupees } from '../../data/garageData';
import { fetchAdminRevenue, type RevenueReportResponse } from '../../lib/api';
import { MonthlyRevenueChart } from './AdminCharts';

export default function AdminRevenueView({
  refreshToken,
}: {
  refreshToken: number;
}) {
  const [report, setReport] = useState<RevenueReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchAdminRevenue()
      .then((res) => {
        if (active) setReport(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load revenue data.'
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

  if (loading) {
    return (
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-10 text-center text-neutral-400">
        Loading revenue analytics...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div
        role="alert"
        className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3 text-sm text-red-200 flex items-center gap-2"
      >
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{error || 'Unable to load revenue report.'}</span>
      </div>
    );
  }

  const { summary, monthlyRevenue, revenueByService, paidBookings } = report;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-white">
          Revenue Management
        </h2>
        <p className="text-sm text-neutral-400 mt-0.5">
          Only <strong className="text-emerald-400">Completed &amp; Paid</strong>{' '}
          bike service bookings are counted in actual revenue.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Total Actual Revenue
            </span>
            <IndianRupee className="w-5 h-5 text-[#F05A1A]" aria-hidden="true" />
          </div>
          <p className="font-mono text-3xl font-extrabold text-white tabular-nums">
            {formatRupees(summary.totalRevenue)}
          </p>
          <p className="text-xs text-emerald-400 mt-1">
            From {summary.completedPaidCount} completed &amp; paid jobs
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Completed Service Revenue
            </span>
            <CheckCircle2 className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="font-mono text-3xl font-extrabold text-white tabular-nums">
            {formatRupees(summary.completedServiceRevenue)}
          </p>
          <p className="text-xs text-neutral-400 mt-1">
            100% verified paid invoices
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Avg. Service Ticket
            </span>
            <TrendingUp className="w-5 h-5 text-sky-400" aria-hidden="true" />
          </div>
          <p className="font-mono text-3xl font-extrabold text-white tabular-nums">
            {formatRupees(summary.averageTicket)}
          </p>
          <p className="text-xs text-neutral-400 mt-1">
            Per completed &amp; paid booking
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Completed Unpaid
            </span>
            <Receipt className="w-5 h-5 text-amber-400" aria-hidden="true" />
          </div>
          <p className="font-mono text-3xl font-extrabold text-white tabular-nums">
            {formatRupees(summary.completedUnpaidRevenue)}
          </p>
          <p className="text-xs text-amber-300 mt-1">
            {summary.completedUnpaidCount} job(s) awaiting payment
          </p>
        </div>
      </div>

      {/* Charts & Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <MonthlyRevenueChart data={monthlyRevenue} />
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#181A1E] border border-white/10 p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold text-white mb-1">
            Revenue by Bike Service
          </h3>
          <p className="text-xs text-neutral-400 mb-5">
            Share of paid revenue across workshop services
          </p>

          {revenueByService.length === 0 ? (
            <p className="text-sm text-neutral-400">
              No completed &amp; paid bookings recorded yet.
            </p>
          ) : (
            <div className="space-y-4">
              {revenueByService.map((item) => {
                const pct =
                  summary.totalRevenue > 0
                    ? Math.round((item.revenue / summary.totalRevenue) * 100)
                    : 0;
                return (
                  <div key={item.serviceTitle} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-white">
                        {item.serviceTitle}{' '}
                        <span className="text-xs text-neutral-400">
                          ({item.count})
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-[#F5A07A]">
                        {formatRupees(item.revenue)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#111214] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[#F05A1A]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Booking-based Revenue Report Table */}
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10">
          <h3 className="font-display text-lg font-bold text-white">
            Booking-Based Revenue Report
          </h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            Completed and paid service invoices included in workshop revenue
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#141518] text-xs uppercase tracking-wider text-neutral-400">
                <th className="py-3 px-4 font-semibold">Booking ID</th>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Bike Model</th>
                <th className="py-3 px-4 font-semibold">Service</th>
                <th className="py-3 px-4 font-semibold">Service Date</th>
                <th className="py-3 px-4 font-semibold">Payment</th>
                <th className="py-3 px-4 font-semibold text-right">
                  Collected Revenue
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {paidBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-neutral-400">
                    No completed &amp; paid bookings yet.
                  </td>
                </tr>
              ) : (
                paidBookings.map((b) => (
                  <tr
                    key={b.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-[#F5A07A]">
                      {b.bookingCode}
                    </td>
                    <td className="py-3 px-4 text-white font-medium">
                      {b.customerName}
                    </td>
                    <td className="py-3 px-4 text-neutral-300">{b.bikeModel}</td>
                    <td className="py-3 px-4 text-neutral-200">
                      {b.serviceTitle}
                    </td>
                    <td className="py-3 px-4 font-mono text-neutral-400">
                      {b.bookingDate}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Paid
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400 text-right">
                      {formatRupees(b.finalPrice)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
