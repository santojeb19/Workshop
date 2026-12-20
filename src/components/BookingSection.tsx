import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Phone,
  MessageCircle,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import {
  GARAGE_CONFIG,
  SERVICES,
  VEHICLE_OPTIONS,
  buildWhatsAppUrl,
  normalizeVehicleNumber,
  type ServiceId,
  type TrackerRecord,
} from '../data/garageData';

interface BookingSectionProps {
  selectedVehicleId: string;
  selectedServiceId: ServiceId;
  onVehicleChange: (vehicleId: string) => void;
  onServiceChange: (serviceId: ServiceId) => void;
  onBookingCreated: (record: TrackerRecord) => void;
  onTrackVehicle: (vehicleNumber: string) => void;
}

interface FormErrors {
  name?: string;
  phone?: string;
  vehicleNumber?: string;
  date?: string;
}

function getTomorrowIso(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().split('T')[0];
}

function getTodayIso(): string {
  return new Date().toISOString().split('T')[0];
}

export default function BookingSection({
  selectedVehicleId,
  selectedServiceId,
  onVehicleChange,
  onServiceChange,
  onBookingCreated,
  onTrackVehicle,
}: BookingSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [date, setDate] = useState(getTomorrowIso);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedRecord, setSubmittedRecord] = useState<TrackerRecord | null>(
    null
  );

  const selectedVehicle =
    VEHICLE_OPTIONS.find((v) => v.id === selectedVehicleId) ??
    VEHICLE_OPTIONS[3];

  const availableServices = SERVICES.filter((s) =>
    s.vehicles.includes(selectedVehicle.category)
  );

  const effectiveService =
    availableServices.find((s) => s.id === selectedServiceId) ??
    availableServices[0];

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    const trimmedName = name.trim();
    const phoneDigits = phone.replace(/\D/g, '').replace(/^91/, '');
    const plateNormalized = normalizeVehicleNumber(vehicleNumber);

    if (trimmedName.length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (plateNormalized.length < 6 || plateNormalized.length > 12) {
      nextErrors.vehicleNumber =
        'Enter a valid vehicle number (e.g. TN-69-AB-1234).';
    }
    if (!date || date < getTodayIso()) {
      nextErrors.date = 'Choose today or a future service date.';
    }

    return nextErrors;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    const normalizedPlate = normalizeVehicleNumber(vehicleNumber);
    const jobNumber = `PC-${Math.floor(2100 + Math.random() * 800)}`;

    const newRecord: TrackerRecord = {
      vehicleNumber: normalizedPlate,
      jobId: jobNumber,
      vehicleModel: selectedVehicle.label,
      vehicleType: selectedVehicle.category === 'car' ? 'Car' : 'Bike',
      ownerName: name.trim(),
      service: effectiveService.title,
      status: 'Received',
      bay: 'Reception Queue',
      mechanicNote: notes.trim()
        ? `Booked online (${date}). Customer note: ${notes.trim()}`
        : `Booked online for ${date}. Our advisor will confirm your bay slot by phone.`,
      updatedAt: 'Just now',
      estimatedReady: `Scheduled for ${date}`,
    };

    onBookingCreated(newRecord);
    setSubmittedRecord(newRecord);
  };

  const handleResetForm = () => {
    setSubmittedRecord(null);
    setName('');
    setPhone('');
    setVehicleNumber('');
    setNotes('');
    setDate(getTomorrowIso());
    setErrors({});
  };

  return (
    <section id="book" className="bg-[#F7F7F5] py-16 sm:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left column: intro & direct call/WhatsApp options */}
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#141518] tracking-tight mb-4">
              Book a Service
            </h2>
            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed mb-8">
              Reserve your bay slot in under a minute. We call to confirm timing before you bring your vehicle in—no payment required online.
            </p>

            <div className="space-y-4 pt-6 border-t border-neutral-200">
              <p className="text-sm font-semibold text-[#141518]">
                Need urgent roadside or same-day help?
              </p>
              <div className="flex flex-col sm:flex-row lg:flex-col gap-3">
                <a
                  href={`tel:${GARAGE_CONFIG.phoneHref}`}
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-white border border-neutral-200 hover:border-[#141518] text-[#141518] font-semibold inline-flex items-center justify-center sm:justify-start gap-2.5 transition-colors"
                >
                  <Phone className="w-5 h-5 text-[#F05A1A]" aria-hidden="true" />
                  <span className="font-mono tabular-nums">
                    {GARAGE_CONFIG.phoneDisplay}
                  </span>
                </a>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-[#1F7A4D] hover:bg-[#18633E] text-white font-semibold inline-flex items-center justify-center sm:justify-start gap-2.5 transition-colors"
                >
                  <MessageCircle className="w-5 h-5" aria-hidden="true" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right column: validated booking form or confirmation */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-sm">
            {submittedRecord ? (
              <div role="status" aria-live="polite" className="py-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-5">
                  <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
                </div>
                <h3 className="font-display text-2xl font-extrabold text-[#141518] mb-2">
                  Service request received
                </h3>
                <p className="text-base text-neutral-600 leading-relaxed mb-6">
                  Thank you, <strong className="text-[#141518]">{submittedRecord.ownerName}</strong>. Your booking for{' '}
                  <strong className="font-mono text-[#141518]">
                    {submittedRecord.vehicleNumber}
                  </strong>{' '}
                  ({submittedRecord.service}) has been logged under job reference{' '}
                  <strong className="font-mono text-[#141518]">
                    {submittedRecord.jobId}
                  </strong>
                  .
                </p>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[#F7F7F5] p-5 mb-6 text-sm">
                  <div>
                    <dt className="text-neutral-500">Vehicle</dt>
                    <dd className="font-semibold text-[#141518] mt-0.5">
                      {submittedRecord.vehicleModel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500">Service</dt>
                    <dd className="font-semibold text-[#141518] mt-0.5">
                      {submittedRecord.service}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500">Preferred Date</dt>
                    <dd className="font-semibold text-[#141518] mt-0.5">
                      {date}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500">Tracker Status</dt>
                    <dd className="font-semibold text-emerald-700 mt-0.5">
                      Received (ready to track)
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => onTrackVehicle(submittedRecord.vehicleNumber)}
                    className="min-h-[48px] px-6 py-3 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    Track My Vehicle
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <a
                    href={buildWhatsAppUrl(
                      `Hi, I booked job ${submittedRecord.jobId} for ${submittedRecord.vehicleNumber} (${submittedRecord.service}) on ${date}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-[#141518] hover:bg-[#24272D] text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    Send on WhatsApp
                  </a>
                </div>

                <button
                  type="button"
                  onClick={handleResetForm}
                  className="mt-5 text-sm font-medium text-neutral-600 hover:text-[#141518] underline underline-offset-4"
                >
                  Book another vehicle
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Full Name */}
                  <div>
                    <label
                      htmlFor="booking-name"
                      className="block text-sm font-semibold text-[#141518] mb-1.5"
                    >
                      Full Name <span className="text-[#D84B10]">*</span>
                    </label>
                    <input
                      id="booking-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Vignesh Kumar"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'booking-name-error' : undefined}
                      className={`w-full min-h-[48px] px-4 rounded-xl border text-base text-[#141518] placeholder:text-neutral-400 transition-colors ${
                        errors.name
                          ? 'border-red-600 bg-red-50/40'
                          : 'border-neutral-300 bg-white focus:border-[#F05A1A]'
                      }`}
                    />
                    {errors.name && (
                      <p
                        id="booking-name-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-700"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{errors.name}</span>
                      </p>
                    )}
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label
                      htmlFor="booking-phone"
                      className="block text-sm font-semibold text-[#141518] mb-1.5"
                    >
                      Phone Number <span className="text-[#D84B10]">*</span>
                    </label>
                    <input
                      id="booking-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 98421 00412"
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'booking-phone-error' : undefined}
                      className={`w-full min-h-[48px] px-4 rounded-xl border text-base text-[#141518] placeholder:text-neutral-400 transition-colors ${
                        errors.phone
                          ? 'border-red-600 bg-red-50/40'
                          : 'border-neutral-300 bg-white focus:border-[#F05A1A]'
                      }`}
                    />
                    {errors.phone && (
                      <p
                        id="booking-phone-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-700"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{errors.phone}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Vehicle Number */}
                  <div>
                    <label
                      htmlFor="booking-vehicle-number"
                      className="block text-sm font-semibold text-[#141518] mb-1.5"
                    >
                      Vehicle Number <span className="text-[#D84B10]">*</span>
                    </label>
                    <input
                      id="booking-vehicle-number"
                      name="vehicleNumber"
                      type="text"
                      required
                      value={vehicleNumber}
                      onChange={(e) =>
                        setVehicleNumber(e.target.value.toUpperCase())
                      }
                      placeholder="e.g. TN-69-AB-1234"
                      aria-invalid={Boolean(errors.vehicleNumber)}
                      aria-describedby={
                        errors.vehicleNumber
                          ? 'booking-plate-error'
                          : undefined
                      }
                      className={`w-full min-h-[48px] px-4 rounded-xl border font-mono text-base uppercase text-[#141518] placeholder:text-neutral-400 placeholder:font-sans placeholder:normal-case transition-colors ${
                        errors.vehicleNumber
                          ? 'border-red-600 bg-red-50/40'
                          : 'border-neutral-300 bg-white focus:border-[#F05A1A]'
                      }`}
                    />
                    {errors.vehicleNumber && (
                      <p
                        id="booking-plate-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-700"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{errors.vehicleNumber}</span>
                      </p>
                    )}
                  </div>

                  {/* Preferred Date */}
                  <div>
                    <label
                      htmlFor="booking-date"
                      className="block text-sm font-semibold text-[#141518] mb-1.5"
                    >
                      Preferred Date <span className="text-[#D84B10]">*</span>
                    </label>
                    <input
                      id="booking-date"
                      name="date"
                      type="date"
                      required
                      min={getTodayIso()}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      aria-invalid={Boolean(errors.date)}
                      aria-describedby={errors.date ? 'booking-date-error' : undefined}
                      className={`w-full min-h-[48px] px-4 rounded-xl border text-base text-[#141518] transition-colors ${
                        errors.date
                          ? 'border-red-600 bg-red-50/40'
                          : 'border-neutral-300 bg-white focus:border-[#F05A1A]'
                      }`}
                    />
                    {errors.date && (
                      <p
                        id="booking-date-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-700"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{errors.date}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Vehicle Type */}
                  <div>
                    <label
                      htmlFor="booking-vehicle-type"
                      className="block text-sm font-semibold text-[#141518] mb-1.5"
                    >
                      Vehicle Type
                    </label>
                    <select
                      id="booking-vehicle-type"
                      value={selectedVehicleId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        onVehicleChange(nextId);
                        const nextVehicle = VEHICLE_OPTIONS.find(
                          (v) => v.id === nextId
                        );
                        if (
                          nextVehicle &&
                          !effectiveService.vehicles.includes(
                            nextVehicle.category
                          )
                        ) {
                          onServiceChange('general-service');
                        }
                      }}
                      className="w-full min-h-[48px] px-4 rounded-xl border border-neutral-300 bg-white text-base text-[#141518] focus:border-[#F05A1A] transition-colors"
                    >
                      {VEHICLE_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Service Type */}
                  <div>
                    <label
                      htmlFor="booking-service"
                      className="block text-sm font-semibold text-[#141518] mb-1.5"
                    >
                      Service Type
                    </label>
                    <select
                      id="booking-service"
                      value={effectiveService.id}
                      onChange={(e) =>
                        onServiceChange(e.target.value as ServiceId)
                      }
                      className="w-full min-h-[48px] px-4 rounded-xl border border-neutral-300 bg-white text-base text-[#141518] focus:border-[#F05A1A] transition-colors"
                    >
                      {availableServices.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Optional note */}
                <div>
                  <label
                    htmlFor="booking-notes"
                    className="block text-sm font-semibold text-[#141518] mb-1.5"
                  >
                    Problem details <span className="font-normal text-neutral-500">(optional)</span>
                  </label>
                  <textarea
                    id="booking-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Brake noise while stopping, AC cooling is weak..."
                    className="w-full px-4 py-3 rounded-xl border border-neutral-300 bg-white text-base text-[#141518] placeholder:text-neutral-400 focus:border-[#F05A1A] transition-colors resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-base font-bold transition-colors"
                >
                  Confirm Service Booking
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
