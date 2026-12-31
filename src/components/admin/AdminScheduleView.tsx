import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Clock,
  UserCheck,
} from 'lucide-react';
import { fetchAdminSchedule, type ScheduleResponse } from '../../lib/api';
import { StatusBadge } from './AdminCharts';

export default function AdminScheduleView() {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  const [schedule, setSchedule] = useState<ScheduleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminSchedule(selectedDate);
      setSchedule(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load workshop schedule.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Workshop Schedule
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Daily &amp; weekly service calendar, slot capacity, mechanic
            assignments, and conflict alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-[#181A1E] border border-white/15 p-1">
            {(['daily', 'weekly'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`min-h-[36px] px-4 rounded-lg text-xs font-bold capitalize transition-colors ${
                  viewMode === mode
                    ? 'bg-[#F05A1A] text-white'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {mode} Calendar
              </button>
            ))}
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Select schedule date"
            className="min-h-[42px] px-3.5 rounded-xl bg-[#181A1E] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
          />
        </div>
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

      {schedule && schedule.conflicts.length > 0 && (
        <div className="rounded-2xl bg-amber-950/40 border border-amber-500/40 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Mechanic Slot Conflict Detected</span>
          </div>
          {schedule.conflicts.map((c, idx) => (
            <p key={idx} className="text-xs text-amber-200">
              <strong>{c.mechanicName}</strong> is assigned to multiple bookings
              on <span className="font-mono">{c.date}</span> ({c.timeSlot}):{' '}
              <span className="font-mono">{c.bookingCodes.join(', ')}</span>
            </p>
          ))}
        </div>
      )}

      {loading || !schedule ? (
        <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-10 text-center text-neutral-400">
          Loading workshop schedule...
        </div>
      ) : (
        <>
          {/* Slot Availability Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {schedule.slotAvailability.map((s) => (
              <div
                key={s.slot}
                className="rounded-2xl bg-[#181A1E] border border-white/10 p-4"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-white inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#F05A1A]" />
                    {s.slot}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                      s.availableSlots > 0
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-red-500/15 text-red-300'
                    }`}
                  >
                    {s.availableSlots > 0
                      ? `${s.availableSlots} open`
                      : 'Full'}
                  </span>
                </div>
                <p className="font-mono text-xs text-neutral-400">
                  {s.bookedCount} / {s.capacity} bay slots booked on{' '}
                  {schedule.date}
                </p>
              </div>
            ))}
          </div>

          {viewMode === 'daily' ? (
            <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5 sm:p-6">
              <h3 className="font-display text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#F05A1A]" />
                Daily Appointments — {schedule.date}
              </h3>

              {schedule.dayBookings.length === 0 ? (
                <p className="text-sm text-neutral-400 py-6 text-center">
                  No appointments scheduled for {schedule.date}. All workshop
                  slots are open.
                </p>
              ) : (
                <div className="space-y-3">
                  {schedule.dayBookings.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl bg-[#111214] border border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#F5A07A]">
                            {b.bookingCode}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white/5 text-neutral-200 font-medium">
                            {b.preferredTime}
                          </span>
                          <span className="text-neutral-400">
                            Est. {b.duration}
                          </span>
                        </div>
                        <p className="font-semibold text-white">
                          {b.customerName} · {b.bikeModel}{' '}
                          {b.vehicleNumber ? `(${b.vehicleNumber})` : ''}
                        </p>
                        <p className="text-xs text-neutral-400">
                          Service: <strong className="text-neutral-200">{b.serviceTitle}</strong> ·{' '}
                          <UserCheck className="w-3.5 h-3.5 inline text-[#F05A1A] mr-1" />
                          {b.assignedMechanicName || 'Mechanic Unassigned'}
                        </p>
                      </div>
                      <StatusBadge status={b.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
              {schedule.weekDays.map((day) => (
                <div
                  key={day.date}
                  className="rounded-2xl bg-[#181A1E] border border-white/10 p-3.5 flex flex-col"
                >
                  <div className="pb-2.5 mb-2.5 border-b border-white/10 flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      {day.label}
                    </span>
                    <span className="font-mono text-[11px] text-[#F5A07A]">
                      {day.bookings.length}
                    </span>
                  </div>
                  {day.bookings.length === 0 ? (
                    <p className="text-[11px] text-neutral-500 py-4 text-center">
                      Open
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {day.bookings.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-lg bg-[#111214] border border-white/10 p-2.5 text-xs space-y-1"
                        >
                          <p className="font-mono font-semibold text-[#F5A07A]">
                            {b.bookingCode}
                          </p>
                          <p className="font-semibold text-white truncate">
                            {b.customerName}
                          </p>
                          <p className="text-[11px] text-neutral-400 truncate">
                            {b.serviceTitle}
                          </p>
                          <p className="text-[10px] text-neutral-500">
                            {b.preferredTime}
                          </p>
                          <StatusBadge status={b.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
