import { formatRupees, type BookingStatus } from '../../data/garageData';

interface MonthlyRevenuePoint {
  month: string;
  label: string;
  revenue: number;
  expenses?: number;
  netProfit?: number;
  bookings?: number;
  completed?: number;
  count?: number;
}

export function MonthlyRevenueChart({
  data,
  title = 'Monthly Revenue vs Expenses',
}: {
  data: MonthlyRevenuePoint[];
  title?: string;
}) {
  const maxVal = Math.max(
    1000,
    ...data.map((d) => Math.max(d.revenue, d.expenses ?? 0))
  );

  return (
    <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <div>
          <h3 className="font-display text-lg font-bold text-white">{title}</h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            Last 6 months confirmed payments &amp; workshop expenses
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium">
          <span className="inline-flex items-center gap-1.5 text-neutral-200">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F05A1A]" />
            Revenue
          </span>
          {data.some((d) => d.expenses !== undefined) && (
            <span className="inline-flex items-center gap-1.5 text-neutral-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
              Expenses
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-6 gap-2.5 sm:gap-4 items-end h-48 pt-4">
        {data.map((point) => {
          const revPct = Math.max(
            point.revenue > 0 ? 10 : 3,
            Math.round((point.revenue / maxVal) * 100)
          );
          const expPct =
            point.expenses !== undefined
              ? Math.max(
                  point.expenses > 0 ? 8 : 3,
                  Math.round((point.expenses / maxVal) * 100)
                )
              : 0;

          return (
            <div
              key={point.month}
              className="flex flex-col items-center h-full justify-end group"
            >
              <div className="text-[10px] font-mono text-neutral-300 mb-1.5 opacity-90 group-hover:text-[#F5A07A] transition-colors truncate max-w-full">
                {point.revenue > 0 ? formatRupees(point.revenue) : '₹0'}
              </div>
              <div className="w-full flex-1 flex items-end gap-1 bg-[#111214] rounded-xl p-1 border border-white/5">
                <div
                  title={`${point.label} Revenue: ${formatRupees(point.revenue)}`}
                  style={{ height: `${revPct}%` }}
                  className={`flex-1 rounded-lg transition-all duration-500 ${
                    point.revenue > 0
                      ? 'bg-gradient-to-t from-[#D84B10] to-[#F5A07A]'
                      : 'bg-white/10'
                  }`}
                />
                {point.expenses !== undefined && (
                  <div
                    title={`${point.label} Expenses: ${formatRupees(point.expenses)}`}
                    style={{ height: `${expPct}%` }}
                    className={`flex-1 rounded-lg transition-all duration-500 ${
                      point.expenses > 0 ? 'bg-sky-400/80' : 'bg-white/5'
                    }`}
                  />
                )}
              </div>
              <span className="text-[11px] font-medium text-neutral-400 mt-2">
                {point.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function WeeklyBookingChart({
  data,
}: {
  data: { date: string; label: string; count: number }[];
}) {
  const maxCount = Math.max(1, ...data.map((d) => d.count));

  return (
    <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 mb-6">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Weekly Booking Trend
          </h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            Bookings scheduled over the last 7 days
          </p>
        </div>
        <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-white/5 text-neutral-300 border border-white/10">
          {data.reduce((s, d) => s + d.count, 0)} total
        </span>
      </div>

      <div className="grid grid-cols-7 gap-2 items-end h-40">
        {data.map((d) => {
          const pct = Math.max(
            d.count > 0 ? 18 : 5,
            Math.round((d.count / maxCount) * 100)
          );
          return (
            <div
              key={d.date}
              className="flex flex-col items-center h-full justify-end"
            >
              <span className="font-mono text-xs text-neutral-200 mb-1">
                {d.count}
              </span>
              <div className="w-full flex-1 flex items-end bg-[#111214] rounded-xl p-1 border border-white/5">
                <div
                  title={`${d.date}: ${d.count} booking(s)`}
                  style={{ height: `${pct}%` }}
                  className={`w-full rounded-lg transition-all duration-500 ${
                    d.count > 0 ? 'bg-[#F05A1A]' : 'bg-white/10'
                  }`}
                />
              </div>
              <span className="text-[11px] text-neutral-400 mt-1.5">
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ServicePopularityChart({
  data,
}: {
  data: { serviceTitle: string; count: number; revenue: number }[];
}) {
  const maxCount = Math.max(1, ...data.map((d) => d.count));

  return (
    <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5 sm:p-6">
      <div className="mb-5">
        <h3 className="font-display text-lg font-bold text-white">
          Service Popularity
        </h3>
        <p className="text-xs text-neutral-400 mt-0.5">
          Most requested bike services and collected revenue
        </p>
      </div>

      {data.length === 0 ? (
        <p className="text-sm text-neutral-400">No booking records yet.</p>
      ) : (
        <div className="space-y-3.5">
          {data.slice(0, 6).map((item) => {
            const pct = Math.round((item.count / maxCount) * 100);
            return (
              <div key={item.serviceTitle} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium text-white">
                    {item.serviceTitle}
                  </span>
                  <span className="font-mono text-neutral-300">
                    {item.count} job(s) ·{' '}
                    <span className="text-[#F5A07A]">
                      {formatRupees(item.revenue)}
                    </span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#111214] overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-[#D84B10] to-[#F5A07A]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const STATUS_COLORS: Record<
  BookingStatus,
  { bar: string; badge: string; stroke: string }
> = {
  Pending: {
    bar: 'bg-amber-400',
    badge: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
    stroke: '#FBBF24',
  },
  Approved: {
    bar: 'bg-sky-400',
    badge: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
    stroke: '#38BDF8',
  },
  'In Progress': {
    bar: 'bg-[#F05A1A]',
    badge: 'text-[#F5A07A] bg-[#F05A1A]/15 border-[#F05A1A]/30',
    stroke: '#F05A1A',
  },
  'Waiting for Spare Parts': {
    bar: 'bg-purple-400',
    badge: 'text-purple-300 bg-purple-500/15 border-purple-500/30',
    stroke: '#C084FC',
  },
  Completed: {
    bar: 'bg-emerald-400',
    badge: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
    stroke: '#34D399',
  },
  Cancelled: {
    bar: 'bg-red-400',
    badge: 'text-red-300 bg-red-500/15 border-red-500/30',
    stroke: '#F87171',
  },
  Rejected: {
    bar: 'bg-red-400',
    badge: 'text-red-300 bg-red-500/15 border-red-500/30',
    stroke: '#F87171',
  },
};

export function BookingStatusChart({
  data,
  total,
}: {
  data: { status: BookingStatus; count: number }[];
  total: number;
}) {
  const safeTotal = Math.max(1, total);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let accumulatedOffset = 0;

  return (
    <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5 sm:p-6">
      <div className="mb-5">
        <h3 className="font-display text-lg font-bold text-white">
          Booking Status Distribution
        </h3>
        <p className="text-xs text-neutral-400 mt-0.5">
          Live breakdown across workshop stages
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-36 h-36 shrink-0">
          <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="16"
            />
            {total > 0 &&
              data.map((item) => {
                if (item.count === 0) return null;
                const segmentLength = (item.count / safeTotal) * circumference;
                const strokeDasharray = `${segmentLength} ${circumference}`;
                const strokeDashoffset = -accumulatedOffset;
                accumulatedOffset += segmentLength;
                const style = STATUS_COLORS[item.status] || STATUS_COLORS.Pending;
                return (
                  <circle
                    key={item.status}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={style.stroke}
                    strokeWidth="16"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="butt"
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              {total}
            </span>
            <span className="text-[11px] text-neutral-400">Bookings</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2">
          {data.map((item) => {
            const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
            const style = STATUS_COLORS[item.status] || STATUS_COLORS.Pending;
            return (
              <div key={item.status} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-200">
                    {item.status}
                  </span>
                  <span className="font-mono text-neutral-400 tabular-nums">
                    {item.count} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#111214] overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const style = STATUS_COLORS[status]?.badge || STATUS_COLORS.Pending.badge;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap ${style}`}
    >
      {status}
    </span>
  );
}
