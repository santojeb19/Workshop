import { useState, type FormEvent } from 'react';
import {
  Search,
  ClipboardCheck,
  Wrench,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  normalizeVehicleNumber,
  type RepairStatus,
  type TrackerRecord,
} from '../data/garageData';

interface ServiceTrackerProps {
  records: TrackerRecord[];
  initialQuery: string;
}

const STAGES: {
  id: RepairStatus;
  label: string;
  description: string;
  icon: typeof ClipboardCheck;
}[] = [
  {
    id: 'Received',
    label: 'Received',
    description: 'Checked in at bay',
    icon: ClipboardCheck,
  },
  {
    id: 'In Progress',
    label: 'In Progress',
    description: 'Work underway',
    icon: Wrench,
  },
  {
    id: 'Ready',
    label: 'Ready',
    description: 'Tested for pickup',
    icon: CheckCircle2,
  },
];

function getStageIndex(status: RepairStatus): number {
  return STAGES.findIndex((s) => s.id === status);
}

export default function ServiceTracker({
  records,
  initialQuery,
}: ServiceTrackerProps) {
  const [query, setQuery] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [hasSearched, setHasSearched] = useState(Boolean(initialQuery));

  const matchedRecord = activeQuery
    ? records.find(
        (r) =>
          normalizeVehicleNumber(r.vehicleNumber) ===
          normalizeVehicleNumber(activeQuery)
      ) ?? null
    : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    setActiveQuery(cleaned);
    setHasSearched(true);
  };

  const handleQuickSample = (plate: string) => {
    setQuery(plate);
    setActiveQuery(plate);
    setHasSearched(true);
  };

  const formatPlate = (raw: string): string => {
    const clean = normalizeVehicleNumber(raw);
    const match = clean.match(/^([A-Z]{2})(\d{2})([A-Z]{1,2})(\d{4})$/);
    if (!match) return clean;
    return `${match[1]}-${match[2]}-${match[3]}-${match[4]}`;
  };

  return (
    <section
      id="tracker"
      className="bg-white py-16 sm:py-24 border-y border-neutral-200/80"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#141518] tracking-tight mb-3">
            Track Your Repair
          </h2>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
            Enter your vehicle registration number to check whether your car or bike is Received, In Progress, or Ready for pickup.
          </p>
        </div>

        {/* Lookup form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row gap-3 mb-4"
        >
          <label htmlFor="tracker-input" className="sr-only">
            Vehicle registration number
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
              placeholder="Enter vehicle number (e.g. TN-69-BX-4821)"
              className="w-full min-h-[52px] pl-12 pr-4 rounded-xl border border-neutral-300 bg-[#F7F7F5] focus:bg-white font-mono text-base uppercase text-[#141518] placeholder:font-sans placeholder:normal-case placeholder:text-neutral-500 focus:border-[#F05A1A] transition-colors"
            />
          </div>
          <button
            type="submit"
            className="min-h-[52px] px-7 py-3 rounded-xl bg-[#141518] hover:bg-[#F05A1A] text-white text-base font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Check Status
          </button>
        </form>

        {/* Quick sample plate buttons */}
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-sm text-neutral-500 mb-8">
          <span>Try sample numbers:</span>
          {records.slice(0, 3).map((rec) => (
            <button
              key={rec.vehicleNumber}
              type="button"
              onClick={() => handleQuickSample(formatPlate(rec.vehicleNumber))}
              className="font-mono text-xs sm:text-sm font-semibold text-[#141518] underline decoration-neutral-300 underline-offset-4 hover:decoration-[#F05A1A] hover:text-[#D84B10] px-1.5 py-1 transition-colors"
            >
              {formatPlate(rec.vehicleNumber)}
            </button>
          ))}
        </div>

        {/* Status output */}
        <div aria-live="polite">
          {matchedRecord ? (
            <div className="rounded-2xl bg-[#F7F7F5] border border-neutral-200 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6 border-b border-neutral-200">
                <div>
                  <p className="text-sm text-neutral-500 mb-1">
                    Job {matchedRecord.jobId}
                    <span aria-hidden="true" className="mx-2 text-neutral-300">
                      ·
                    </span>
                    {matchedRecord.vehicleType}
                    <span aria-hidden="true" className="mx-2 text-neutral-300">
                      ·
                    </span>
                    Updated {matchedRecord.updatedAt}
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-[#141518]">
                    {matchedRecord.vehicleModel}
                  </h3>
                  <p className="font-mono text-sm font-semibold text-neutral-600 mt-0.5">
                    {formatPlate(matchedRecord.vehicleNumber)}
                  </p>
                </div>

                <div
                  className={`inline-flex items-center gap-2 self-start sm:self-center px-4 py-2 rounded-xl text-sm font-bold ${
                    matchedRecord.status === 'Ready'
                      ? 'bg-emerald-100 text-emerald-900'
                      : matchedRecord.status === 'In Progress'
                        ? 'bg-[#F05A1A]/15 text-[#B53D0A]'
                        : 'bg-neutral-200 text-[#141518]'
                  }`}
                >
                  {matchedRecord.status === 'Ready' ? (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ) : matchedRecord.status === 'In Progress' ? (
                    <Wrench className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>Status: {matchedRecord.status}</span>
                </div>
              </div>

              {/* 3-stage progress stepper */}
              <ol
                aria-label="Repair progress stages"
                className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-7"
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

              {/* Details & mechanic note */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-5 border-t border-neutral-200 text-sm">
                <div>
                  <p className="text-neutral-500 mb-0.5">Service</p>
                  <p className="font-semibold text-[#141518]">
                    {matchedRecord.service}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500 mb-0.5">Assigned Bay</p>
                  <p className="font-semibold text-[#141518]">
                    {matchedRecord.bay}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500 mb-0.5">Estimated Delivery</p>
                  <p className="font-semibold text-[#141518]">
                    {matchedRecord.estimatedReady}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-5 border-t border-neutral-200">
                <p className="text-xs font-semibold text-neutral-500 mb-1">
                  Mechanic Update
                </p>
                <p className="text-sm sm:text-base text-[#141518] leading-relaxed">
                  {matchedRecord.mechanicNote}
                </p>
              </div>
            </div>
          ) : hasSearched ? (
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
                  No active job found for{' '}
                  <span className="font-mono">{formatPlate(activeQuery)}</span>
                </p>
                <p className="text-sm text-neutral-600 mt-1">
                  Double-check your registration number or try one of the sample numbers above.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
