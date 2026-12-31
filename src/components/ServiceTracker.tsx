import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  ClipboardCheck,
  Wrench,
  CheckCircle2,
  AlertCircle,
  BadgeCheck,
  XCircle,
} from 'lucide-react';
import {
  formatRupees,
  normalizeVehicleNumber,
  type BookingStatus,
} from '../data/garageData';
import { trackBookingByQuery, type TrackedBookingResult } from '../lib/api';

interface ServiceTrackerProps {
  initialQuery: string;
}

const STAGES: {
  id: 'Pending' | 'Approved' | 'In Progress' | 'Waiting for Spare Parts' | 'Completed';
  label: string;
  description: string;
  icon: typeof ClipboardCheck;
}[] = [
  {
    id: 'Pending',
    label: 'Pending',
    description: 'Booking logged',
    icon: ClipboardCheck,
  },
  {
    id: 'Approved',
    label: 'Approved',
    description: 'Slot confirmed',
    icon: BadgeCheck,
  },
  {
    id: 'In Progress',
    label: 'In Progress',
    description: 'Work underway',
    icon: Wrench,
  },
  {
    id: 'Completed',
    label: 'Completed',
    description: 'Ready for pickup',
    icon: CheckCircle2,
  },
];

function getStageIndex(status: BookingStatus): number {
  if (status === 'Waiting for Spare Parts') return 2;
  return STAGES.findIndex((s) => s.id === status);
}

function formatPlate(raw: string): string {
  if (!raw) return 'Not provided';
  const clean = normalizeVehicleNumber(raw);
  const match = clean.match(/^([A-Z]{2})(\d{2})([A-Z]{1,2})(\d{4})$/);
  if (!match) return clean;
  return `${match[1]}-${match[2]}-${match[3]}-${match[4]}`;
}

export default function ServiceTracker({ initialQuery }: ServiceTrackerProps) {
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const startingQuery = initialQuery || urlQuery;

  const [query, setQuery] = useState(startingQuery);
  const [activeQuery, setActiveQuery] = useState(startingQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(Boolean(startingQuery));
  const [matchedRecord, setMatchedRecord] =
    useState<TrackedBookingResult | null>(null);

  const runLookup = async (lookupText: string) => {
    const cleaned = lookupText.trim();
    if (!cleaned) return;
    setActiveQuery(cleaned);
    setHasSearched(true);
    setLoading(true);
    setError('');
    try {
      const result = await trackBookingByQuery(cleaned);
      setMatchedRecord(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to check booking status.'
      );
      setMatchedRecord(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (startingQuery) {
      void runLookup(startingQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startingQuery]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runLookup(query);
  };

  return (
    <section className="bg-white py-12 sm:py-16 lg:py-20 flex-1">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#141518] tracking-tight mb-3">
            Track Your Bike Repair
          </h2>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
            Enter your Booking ID (e.g. PB-2041), bike registration number, or
            phone number to check live workshop updates.
          </p>
        </div>

        {/* Lookup form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row gap-3 mb-8"
        >
          <label htmlFor="tracker-input" className="sr-only">
            Booking ID, bike registration number, or phone
          </label>
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="tracker-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value.toUpperCase())}
              placeholder="Enter Booking ID (PB-2041) or Bike No. (TN-69-BX-4821)"
              className="w-full min-h-[52px] pl-12 pr-4 rounded-xl border border-neutral-300 bg-[#F7F7F5] focus:bg-white font-mono text-base uppercase text-[#141518] placeholder:font-sans placeholder:normal-case placeholder:text-neutral-500 focus:border-[#F05A1A] transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[52px] px-7 py-3 rounded-xl bg-[#141518] hover:bg-[#F05A1A] disabled:opacity-60 text-white text-base font-bold transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? 'Checking...' : 'Check Status'}
          </button>
        </form>

        {/* Status output */}
        <div aria-live="polite">
          {error ? (
            <div
              role="alert"
              className="rounded-2xl bg-red-50 border border-red-200 p-6 flex items-start gap-3"
            >
              <AlertCircle
                className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
          ) : matchedRecord ? (
            <div className="rounded-2xl bg-[#F7F7F5] border border-neutral-200 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-neutral-200">
                <div>
                  <p className="text-sm text-neutral-500 mb-1">
                    Booking {matchedRecord.bookingCode}
                    <span aria-hidden="true" className="mx-2 text-neutral-300">
                      ·
                    </span>
                    {matchedRecord.bikeType}
                    <span aria-hidden="true" className="mx-2 text-neutral-300">
                      ·
                    </span>
                    Updated{' '}
                    {new Date(matchedRecord.updatedAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-[#141518]">
                    {matchedRecord.bikeModel}
                  </h3>
                  <p className="font-mono text-sm font-semibold text-neutral-600 mt-0.5">
                    {matchedRecord.vehicleNumber
                      ? formatPlate(matchedRecord.vehicleNumber)
                      : matchedRecord.bookingCode}
                  </p>
                </div>

                <div
                  className={`inline-flex items-center gap-2 self-start sm:self-center px-4 py-2 rounded-xl text-sm font-bold ${
                    matchedRecord.status === 'Completed'
                      ? 'bg-emerald-100 text-emerald-900'
                      : matchedRecord.status === 'Approved'
                        ? 'bg-sky-100 text-sky-900'
                        : matchedRecord.status === 'In Progress'
                          ? 'bg-[#F05A1A]/15 text-[#B53D0A]'
                          : matchedRecord.status === 'Waiting for Spare Parts'
                            ? 'bg-purple-100 text-purple-900'
                            : matchedRecord.status === 'Rejected' ||
                                matchedRecord.status === 'Cancelled'
                              ? 'bg-red-100 text-red-900'
                              : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {matchedRecord.status === 'Completed' ? (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ) : matchedRecord.status === 'Approved' ? (
                    <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                  ) : matchedRecord.status === 'In Progress' ||
                    matchedRecord.status === 'Waiting for Spare Parts' ? (
                    <Wrench className="w-4 h-4" aria-hidden="true" />
                  ) : matchedRecord.status === 'Rejected' ||
                    matchedRecord.status === 'Cancelled' ? (
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>Status: {matchedRecord.status}</span>
                </div>
              </div>

              {/* Progress stepper */}
              {matchedRecord.status === 'Rejected' ||
              matchedRecord.status === 'Cancelled' ? (
                <div className="my-6 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-900">
                  This booking request was marked as{' '}
                  <strong>{matchedRecord.status}</strong>. Please call or
                  WhatsApp the workshop to arrange an alternate slot.
                </div>
              ) : (
                <ol
                  aria-label="Repair progress stages"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 py-7"
                >
                  {STAGES.map((stage, index) => {
                    const currentIndex = getStageIndex(matchedRecord.status);
                    const isComplete = index < currentIndex;
                    const isCurrent = index === currentIndex;
                    const Icon = stage.icon;

                    return (
                      <li
                        key={stage.id}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={`rounded-xl p-4 border transition-colors ${
                          isCurrent
                            ? 'bg-white border-[#F05A1A] shadow-sm'
                            : isComplete
                              ? 'bg-white border-emerald-200'
                              : 'bg-neutral-100/70 border-neutral-200 text-neutral-500'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                              isCurrent
                                ? 'bg-[#F05A1A] text-white'
                                : isComplete
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-neutral-200 text-neutral-500'
                            }`}
                          >
                            <Icon className="w-5 h-5" aria-hidden="true" />
                          </div>
                          <div>
                            <p
                              className={`font-display font-bold text-base ${
                                isCurrent || isComplete
                                  ? 'text-[#141518]'
                                  : 'text-neutral-500'
                              }`}
                            >
                              {stage.label}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {isComplete
                                ? 'Completed'
                                : isCurrent
                                  ? 'Current stage'
                                  : stage.description}
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}

              {/* Details & mechanic note */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-5 border-t border-neutral-200 text-sm">
                <div>
                  <p className="text-neutral-500 mb-0.5">Service</p>
                  <p className="font-semibold text-[#141518]">
                    {matchedRecord.serviceTitle}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500 mb-0.5">Assigned Bay &amp; Mechanic</p>
                  <p className="font-semibold text-[#141518]">
                    {matchedRecord.bay}
                    {matchedRecord.assignedMechanicName
                      ? ` · ${matchedRecord.assignedMechanicName}`
                      : ''}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500 mb-0.5">Appointment</p>
                  <p className="font-semibold text-[#141518]">
                    {matchedRecord.bookingDate} · {matchedRecord.preferredTime}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500 mb-0.5">
                    {matchedRecord.status === 'Completed'
                      ? 'Final Service Amount'
                      : 'Estimated Range'}
                  </p>
                  <p className="font-mono font-semibold text-[#141518]">
                    {matchedRecord.status === 'Completed'
                      ? formatRupees(matchedRecord.finalPrice)
                      : `${formatRupees(matchedRecord.estimatedMinPrice)} – ${formatRupees(matchedRecord.estimatedMaxPrice)}`}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-5 border-t border-neutral-200">
                <p className="text-xs font-semibold text-neutral-500 mb-1">
                  Workshop Update
                </p>
                <p className="text-sm sm:text-base text-[#141518] leading-relaxed">
                  {matchedRecord.mechanicNote}
                </p>
              </div>
            </div>
          ) : hasSearched && !loading ? (
            <div
              role="status"
              className="rounded-2xl bg-[#F7F7F5] border border-neutral-200 p-6 flex items-start gap-3"
            >
              <AlertCircle
                className="w-5 h-5 text-[#D84B10] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-[#141518]">
                  No booking found for{' '}
                  <span className="font-mono">{activeQuery}</span>
                </p>
                <p className="text-sm text-neutral-600 mt-1">
                  Double-check your Booking ID (e.g. PB-2041), bike registration
                  number, or registered mobile number.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
