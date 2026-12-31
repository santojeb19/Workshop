import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileText,
  TrendingUp,
} from 'lucide-react';
import { formatRupees } from '../../data/garageData';
import { fetchAdminReports, type ReportsResponse } from '../../lib/api';
import { downloadCsvReport, printReportPdf } from '../../lib/invoicePdf';

type ReportTab =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'services'
  | 'mechanics'
  | 'customers'
  | 'parts'
  | 'expenses'
  | 'pnl';

const REPORT_TABS: { id: ReportTab; label: string }[] = [
  { id: 'daily', label: 'Daily Bookings' },
  { id: 'weekly', label: 'Weekly Bookings' },
  { id: 'monthly', label: 'Monthly Bookings' },
  { id: 'yearly', label: 'Yearly Revenue' },
  { id: 'services', label: 'Service Performance' },
  { id: 'mechanics', label: 'Mechanic Performance' },
  { id: 'customers', label: 'Customer Activity' },
  { id: 'parts', label: 'Spare Parts Usage' },
  { id: 'expenses', label: 'Expense Report' },
  { id: 'pnl', label: 'Profit & Loss' },
];

export default function AdminReportsView({
  refreshToken,
}: {
  refreshToken: number;
}) {
  const [reports, setReports] = useState<ReportsResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ReportTab>('daily');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchAdminReports()
      .then((res) => {
        if (active) setReports(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load reports.'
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
        Generating live workshop analytics...
      </div>
    );
  }

  if (error || !reports) {
    return (
      <div
        role="alert"
        className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3 text-sm text-red-200 flex items-center gap-2"
      >
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{error || 'Unable to load reports.'}</span>
      </div>
    );
  }

  const getExportTable = (): {
    title: string;
    subtitle: string;
    headers: string[];
    rows: (string | number)[][];
  } => {
    switch (activeTab) {
      case 'daily':
        return {
          title: 'Daily Booking Report',
          subtitle: 'Bookings & collected revenue grouped by service date',
          headers: ['Date', 'Total Bookings', 'Completed', 'Pending', 'Cancelled', 'Collected Revenue (INR)'],
          rows: reports.dailyBookings.map((d) => [
            d.date,
            d.total,
            d.completed,
            d.pending,
            d.cancelled,
            d.revenue,
          ]),
        };
      case 'weekly':
        return {
          title: 'Weekly Booking Report',
          subtitle: 'Bookings scheduled over the past 7 days',
          headers: ['Booking ID', 'Date', 'Time', 'Customer', 'Bike Model', 'Service', 'Status'],
          rows: reports.weeklyBookings.map((b) => [
            b.bookingCode,
            b.bookingDate,
            b.preferredTime,
            b.customerName,
            b.bikeModel,
            b.serviceTitle,
            b.status,
          ]),
        };
      case 'monthly':
        return {
          title: 'Monthly Booking Report',
          subtitle: 'Monthly booking volume, revenue, and expenses',
          headers: ['Month', 'Total Bookings', 'Completed', 'Cancelled', 'Revenue (INR)', 'Expenses (INR)'],
          rows: reports.monthlyReport.map((m) => [
            m.month,
            m.total,
            m.completed,
            m.cancelled,
            m.revenue,
            m.expenses,
          ]),
        };
      case 'yearly':
        return {
          title: 'Yearly Revenue Report',
          subtitle: 'Annual confirmed revenue, expenses, and net profit',
          headers: ['Year', 'Paid Invoices', 'Revenue (INR)', 'Expenses (INR)', 'Net Profit (INR)'],
          rows: reports.yearlyRevenue.map((y) => [
            y.year,
            y.invoicesCount,
            y.revenue,
            y.expenses,
            y.netProfit,
          ]),
        };
      case 'services':
        return {
          title: 'Service Performance Report',
          subtitle: 'Bookings and revenue by bike service type',
          headers: ['Service', 'Bookings', 'Completed', 'Collected Revenue (INR)'],
          rows: reports.servicePerformance.map((s) => [
            s.serviceTitle,
            s.bookings,
            s.completed,
            s.revenue,
          ]),
        };
      case 'mechanics':
        return {
          title: 'Mechanic Performance Report',
          subtitle: 'Workload, completed jobs, and revenue generated per mechanic',
          headers: ['Mechanic', 'Specialization', 'Availability', 'Assigned', 'Completed', 'Revenue (INR)'],
          rows: reports.mechanicPerformance.map((m) => [
            m.name,
            m.specialization,
            m.availability,
            m.assignedCount,
            m.completedCount,
            m.revenueGenerated,
          ]),
        };
      case 'customers':
        return {
          title: 'Customer Activity Report',
          subtitle: 'Registered riders, service count, and total paid spend',
          headers: ['Customer', 'Phone', 'Email', 'Bookings', 'Completed', 'Total Spent (INR)', 'Last Visit'],
          rows: reports.customerActivity.map((c) => [
            c.fullName,
            c.phone,
            c.email,
            c.bookings,
            c.completed,
            c.totalSpent,
            c.lastVisit,
          ]),
        };
      case 'parts':
        return {
          title: 'Spare Parts Usage Report',
          subtitle: 'Inventory parts consumed across workshop jobs',
          headers: ['Part ID', 'Part Name', 'Category', 'Booking', 'Qty Used', 'Unit Price (INR)', 'Total Value (INR)', 'Date'],
          rows: reports.sparePartsUsage.map((p) => [
            p.partCode,
            p.partName,
            p.category,
            p.bookingCode,
            p.quantityUsed,
            p.unitPrice,
            p.totalValue,
            p.usedAt.slice(0, 10),
          ]),
        };
      case 'expenses':
        return {
          title: 'Workshop Expense Report',
          subtitle: 'Recorded operational & parts purchase expenses',
          headers: ['Date', 'Category', 'Description', 'Payment Method', 'Amount (INR)'],
          rows: reports.expenseReport.map((e) => [
            e.expenseDate,
            e.category,
            e.description,
            e.paymentMethod,
            e.amount,
          ]),
        };
      case 'pnl':
        return {
          title: 'Profit & Loss Report',
          subtitle: `Overall and ${reports.profitAndLoss.currentMonth} summary`,
          headers: ['Metric', 'Amount (INR)'],
          rows: [
            ['Total Confirmed Revenue', reports.profitAndLoss.totalRevenue],
            ['Total Workshop Expenses', reports.profitAndLoss.totalExpenses],
            ['Overall Net Profit', reports.profitAndLoss.netProfit],
            [`${reports.profitAndLoss.currentMonth} Revenue`, reports.profitAndLoss.currentMonthRevenue],
            [`${reports.profitAndLoss.currentMonth} Expenses`, reports.profitAndLoss.currentMonthExpenses],
            [`${reports.profitAndLoss.currentMonth} Net Profit`, reports.profitAndLoss.currentMonthNetProfit],
          ],
        };
    }
  };

  const currentExport = getExportTable();

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Reports &amp; Analytics
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Live database reports across bookings, services, mechanics,
            inventory, expenses, and net profit with CSV &amp; PDF export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadCsvReport(
                `pcbc-${activeTab}-report.csv`,
                currentExport.headers,
                currentExport.rows
              )
            }
            className="min-h-[40px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-bold text-white inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#F05A1A]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() =>
              printReportPdf(
                currentExport.title,
                currentExport.subtitle,
                currentExport.headers,
                currentExport.rows
              )
            }
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-xs font-bold text-white inline-flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-[#F05A1A] text-white'
                : 'bg-[#181A1E] border border-white/10 text-neutral-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'pnl' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
            <p className="text-xs text-neutral-400 uppercase font-semibold">
              Total Confirmed Revenue
            </p>
            <p className="font-mono text-2xl font-extrabold text-emerald-400 mt-2">
              {formatRupees(reports.profitAndLoss.totalRevenue)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
            <p className="text-xs text-neutral-400 uppercase font-semibold">
              Total Workshop Expenses
            </p>
            <p className="font-mono text-2xl font-extrabold text-red-300 mt-2">
              {formatRupees(reports.profitAndLoss.totalExpenses)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5">
            <p className="text-xs text-neutral-400 uppercase font-semibold flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#F05A1A]" />
              Net Profit
            </p>
            <p
              className={`font-mono text-2xl font-extrabold mt-2 ${
                reports.profitAndLoss.netProfit >= 0
                  ? 'text-emerald-400'
                  : 'text-red-400'
              }`}
            >
              {formatRupees(reports.profitAndLoss.netProfit)}
            </p>
          </div>
        </div>
      )}

      {/* Report Data Table */}
      <div className="rounded-2xl bg-[#181A1E] border border-white/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10">
          <h3 className="font-display text-lg font-bold text-white">
            {currentExport.title}
          </h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            {currentExport.subtitle}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#141518] text-xs uppercase tracking-wider text-neutral-400">
                {currentExport.headers.map((h) => (
                  <th key={h} className="py-3 px-4 font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {currentExport.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={currentExport.headers.length}
                    className="py-10 text-center text-neutral-400"
                  >
                    No records found for this report.
                  </td>
                </tr>
              ) : (
                currentExport.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    {row.map((cell, cIdx) => {
                      const header = currentExport.headers[cIdx] || '';
                      const isCurrency = header.includes('(INR)');
                      return (
                        <td
                          key={cIdx}
                          className={`py-3 px-4 whitespace-nowrap ${
                            isCurrency
                              ? 'font-mono font-semibold text-[#F5A07A]'
                              : cIdx === 0
                                ? 'font-medium text-white'
                                : 'text-neutral-300'
                          }`}
                        >
                          {isCurrency ? formatRupees(Number(cell)) : String(cell)}
                        </td>
                      );
                    })}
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
