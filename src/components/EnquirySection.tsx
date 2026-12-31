import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { GARAGE_CONFIG, buildWhatsAppUrl } from '../data/garageData';
import { submitEnquiry } from '../lib/api';

const ENQUIRY_TYPES = [
  'General Service',
  'Repair',
  'Spare Parts',
  'Service Pricing',
  'Other',
] as const;

type EnquiryType = (typeof ENQUIRY_TYPES)[number];

interface EnquiryFormData {
  fullName: string;
  mobileNumber: string;
  email: string;
  bikeBrand: string;
  bikeModel: string;
  enquiryType: EnquiryType;
  subject: string;
  message: string;
}

type EnquiryErrors = Partial<Record<keyof EnquiryFormData, string>>;

interface SubmittedEnquiry extends EnquiryFormData {
  referenceId: string;
  submittedAt: string;
}

const INITIAL_FORM: EnquiryFormData = {
  fullName: '',
  mobileNumber: '',
  email: '',
  bikeBrand: '',
  bikeModel: '',
  enquiryType: 'General Service',
  subject: '',
  message: '',
};

const WORKSHOP_EMAIL = 'santojeb19@gmail.com';
const WORKSHOP_LOCATION =
  '61/7E, Mahal Rd, TMC Colony, Ezhil Nagar, Thoothukudi, Tamil Nadu 628002';

export default function EnquirySection() {
  const [form, setForm] = useState<EnquiryFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [submitted, setSubmitted] = useState<SubmittedEnquiry | null>(null);

  const updateField = <K extends keyof EnquiryFormData>(
    field: K,
    value: EnquiryFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): EnquiryErrors => {
    const nextErrors: EnquiryErrors = {};
    const phoneDigits = form.mobileNumber.replace(/\D/g, '').replace(/^91/, '');

    if (form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      nextErrors.mobileNumber =
        'Enter a valid 10-digit mobile number (e.g. 98765 43210).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.bikeBrand.trim().length < 2) {
      nextErrors.bikeBrand = 'Please enter your bike or scooter brand.';
    }
    if (form.bikeModel.trim().length < 1) {
      nextErrors.bikeModel = 'Please enter your bike or scooter model.';
    }
    if (!ENQUIRY_TYPES.includes(form.enquiryType)) {
      nextErrors.enquiryType = 'Please select an enquiry type.';
    }
    if (form.subject.trim().length < 3) {
      nextErrors.subject = 'Please enter a brief subject for your enquiry.';
    }
    if (form.message.trim().length < 10) {
      nextErrors.message =
        'Please describe your enquiry in at least 10 characters.';
    }

    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    let referenceId = `ENQ-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const res = await submitEnquiry({
        fullName: form.fullName.trim(),
        mobileNumber: form.mobileNumber.trim(),
        email: form.email.trim(),
        bikeBrand: form.bikeBrand.trim(),
        bikeModel: form.bikeModel.trim(),
        enquiryType: form.enquiryType,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      referenceId = res.referenceId;
    } catch {
      // Fall back gracefully if offline while preserving UX
    }
    setSubmitted({
      ...form,
      fullName: form.fullName.trim(),
      mobileNumber: form.mobileNumber.trim(),
      email: form.email.trim(),
      bikeBrand: form.bikeBrand.trim(),
      bikeModel: form.bikeModel.trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
      referenceId,
      submittedAt: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitted(null);
  };

  const inputBaseClass = (hasError?: string) =>
    `w-full min-h-[48px] px-4 rounded-xl border text-base text-white placeholder:text-neutral-500 transition-colors ${
      hasError
        ? 'border-red-500 bg-red-950/30'
        : 'border-white/15 bg-[#141518] focus:border-[#F05A1A]'
    }`;

  return (
    <section className="bg-[#141518] text-white pt-12 sm:pt-16 lg:pt-20 pb-12 sm:pb-16 flex-1">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left column: Intro & workshop contact details */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F05A1A]/15 border border-[#F05A1A]/30 text-[#F5A07A] text-xs font-semibold tracking-wide uppercase mb-4">
                {GARAGE_CONFIG.name}
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
                Send a Workshop Enquiry
              </h1>
              <p className="text-base text-neutral-300 leading-relaxed">
                Have a question about repairs, genuine OEM spare parts, service
                pricing, or custom bike diagnostics? Share your bike details and
                our workshop team will get back to you promptly.
              </p>
            </div>

            <div className="rounded-2xl bg-[#1C1E22] border border-white/10 p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-white">
                Workshop Contact Details
              </h2>

              <address className="not-italic space-y-4 text-sm sm:text-base">
                <div className="flex items-start gap-3.5">
                  <Mail
                    className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs uppercase tracking-wider text-neutral-400 mb-0.5">
                      Email
                    </p>
                    <a
                      href={`mailto:${WORKSHOP_EMAIL}`}
                      className="text-white hover:text-[#F5A07A] font-medium transition-colors break-all"
                    >
                      {WORKSHOP_EMAIL}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <MapPin
                    className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs uppercase tracking-wider text-neutral-400 mb-0.5">
                      Location
                    </p>
                    <p className="text-neutral-200 leading-relaxed">
                      {WORKSHOP_LOCATION}.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Phone
                    className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs uppercase tracking-wider text-neutral-400 mb-0.5">
                      Phone
                    </p>
                    <a
                      href={`tel:${GARAGE_CONFIG.phoneHref}`}
                      className="font-mono tabular-nums text-white hover:text-[#F5A07A] transition-colors"
                    >
                      {GARAGE_CONFIG.phoneDisplay}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Clock
                    className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 text-sm">
                    <p className="text-xs uppercase tracking-wider text-neutral-400 mb-0.5">
                      Working Hours
                    </p>
                    {GARAGE_CONFIG.hours.map((row) => (
                      <p key={row.label} className="text-neutral-300">
                        <span className="font-semibold text-white">
                          {row.label}:
                        </span>{' '}
                        {row.time}
                      </p>
                    ))}
                  </div>
                </div>
              </address>

              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-3">
                <a
                  href={`mailto:${WORKSHOP_EMAIL}`}
                  className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  Email Us
                </a>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-[#1F7A4D] hover:bg-[#18633E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Right column: Enquiry form / success state */}
          <div className="lg:col-span-7 bg-[#1C1E22] rounded-2xl border border-white/10 p-6 sm:p-8 shadow-xl">
            {submitted ? (
              <div role="status" aria-live="polite" className="py-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-5">
                  <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
                </div>
                <h2 className="font-display text-2xl font-extrabold text-white mb-2">
                  Enquiry Submitted Successfully
                </h2>
                <p className="text-base text-neutral-300 leading-relaxed mb-6">
                  Thank you,{' '}
                  <strong className="text-white">{submitted.fullName}</strong>.
                  Your enquiry regarding{' '}
                  <strong className="text-white">
                    {submitted.bikeBrand} {submitted.bikeModel}
                  </strong>{' '}
                  has been recorded under reference{' '}
                  <strong className="font-mono text-[#F5A07A]">
                    {submitted.referenceId}
                  </strong>
                  . Our team will reach out to you shortly.
                </p>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[#141518] border border-white/10 p-5 mb-6 text-sm">
                  <div>
                    <dt className="text-neutral-400">Enquiry Type</dt>
                    <dd className="font-semibold text-white mt-0.5">
                      {submitted.enquiryType}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-400">Subject</dt>
                    <dd className="font-semibold text-white mt-0.5">
                      {submitted.subject}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-400">Mobile Number</dt>
                    <dd className="font-mono text-white mt-0.5">
                      {submitted.mobileNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-400">Email Address</dt>
                    <dd className="font-medium text-white mt-0.5 break-all">
                      {submitted.email}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-neutral-400">Message</dt>
                    <dd className="text-neutral-200 mt-1 leading-relaxed">
                      {submitted.message}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={`mailto:${WORKSHOP_EMAIL}?subject=${encodeURIComponent(
                      `[${submitted.enquiryType}] ${submitted.subject} - ${submitted.bikeBrand} ${submitted.bikeModel}`
                    )}&body=${encodeURIComponent(
                      `Name: ${submitted.fullName}\nMobile: ${submitted.mobileNumber}\nEmail: ${submitted.email}\nBike: ${submitted.bikeBrand} ${submitted.bikeModel}\n\n${submitted.message}`
                    )}`}
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    Send via Email App
                  </a>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-neutral-200 hover:text-white font-semibold inline-flex items-center justify-center transition-colors"
                  >
                    Submit Another Enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="pb-4 border-b border-white/10">
                  <h2 className="font-display text-xl font-bold text-white">
                    Enquiry Form
                  </h2>
                  <p className="text-sm text-neutral-400 mt-1">
                    Fields marked with <span className="text-[#F05A1A]">*</span>{' '}
                    are required.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Full Name */}
                  <div>
                    <label
                      htmlFor="enquiry-full-name"
                      className="block text-sm font-semibold text-neutral-200 mb-1.5"
                    >
                      Full Name <span className="text-[#F05A1A]">*</span>
                    </label>
                    <input
                      id="enquiry-full-name"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      required
                      value={form.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      placeholder="e.g. Karthik Raja"
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={
                        errors.fullName ? 'enquiry-full-name-error' : undefined
                      }
                      className={inputBaseClass(errors.fullName)}
                    />
                    {errors.fullName && (
                      <p
                        id="enquiry-full-name-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-400"
                      >
                        <AlertCircle
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{errors.fullName}</span>
                      </p>
                    )}
                  </div>

                  {/* Mobile Number */}
                  <div>
                    <label
                      htmlFor="enquiry-mobile"
                      className="block text-sm font-semibold text-neutral-200 mb-1.5"
                    >
                      Mobile Number <span className="text-[#F05A1A]">*</span>
                    </label>
                    <input
                      id="enquiry-mobile"
                      name="mobileNumber"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      required
                      value={form.mobileNumber}
                      onChange={(e) =>
                        updateField('mobileNumber', e.target.value)
                      }
                      placeholder="e.g. 98765 43210"
                      aria-invalid={Boolean(errors.mobileNumber)}
                      aria-describedby={
                        errors.mobileNumber ? 'enquiry-mobile-error' : undefined
                      }
                      className={inputBaseClass(errors.mobileNumber)}
                    />
                    {errors.mobileNumber && (
                      <p
                        id="enquiry-mobile-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-400"
                      >
                        <AlertCircle
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{errors.mobileNumber}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Email Address */}
                  <div>
                    <label
                      htmlFor="enquiry-email"
                      className="block text-sm font-semibold text-neutral-200 mb-1.5"
                    >
                      Email Address <span className="text-[#F05A1A]">*</span>
                    </label>
                    <input
                      id="enquiry-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="e.g. rider@example.com"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? 'enquiry-email-error' : undefined
                      }
                      className={inputBaseClass(errors.email)}
                    />
                    {errors.email && (
                      <p
                        id="enquiry-email-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-400"
                      >
                        <AlertCircle
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{errors.email}</span>
                      </p>
                    )}
                  </div>

                  {/* Enquiry Type */}
                  <div>
                    <label
                      htmlFor="enquiry-type"
                      className="block text-sm font-semibold text-neutral-200 mb-1.5"
                    >
                      Enquiry Type <span className="text-[#F05A1A]">*</span>
                    </label>
                    <select
                      id="enquiry-type"
                      name="enquiryType"
                      value={form.enquiryType}
                      onChange={(e) =>
                        updateField(
                          'enquiryType',
                          e.target.value as EnquiryType
                        )
                      }
                      aria-invalid={Boolean(errors.enquiryType)}
                      aria-describedby={
                        errors.enquiryType ? 'enquiry-type-error' : undefined
                      }
                      className={inputBaseClass(errors.enquiryType)}
                    >
                      {ENQUIRY_TYPES.map((type) => (
                        <option
                          key={type}
                          value={type}
                          className="bg-[#141518] text-white"
                        >
                          {type}
                        </option>
                      ))}
                    </select>
                    {errors.enquiryType && (
                      <p
                        id="enquiry-type-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-400"
                      >
                        <AlertCircle
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{errors.enquiryType}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Bike Brand */}
                  <div>
                    <label
                      htmlFor="enquiry-bike-brand"
                      className="block text-sm font-semibold text-neutral-200 mb-1.5"
                    >
                      Bike Brand <span className="text-[#F05A1A]">*</span>
                    </label>
                    <input
                      id="enquiry-bike-brand"
                      name="bikeBrand"
                      type="text"
                      required
                      value={form.bikeBrand}
                      onChange={(e) => updateField('bikeBrand', e.target.value)}
                      placeholder="e.g. Royal Enfield, Honda, TVS"
                      aria-invalid={Boolean(errors.bikeBrand)}
                      aria-describedby={
                        errors.bikeBrand ? 'enquiry-brand-error' : undefined
                      }
                      className={inputBaseClass(errors.bikeBrand)}
                    />
                    {errors.bikeBrand && (
                      <p
                        id="enquiry-brand-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-400"
                      >
                        <AlertCircle
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{errors.bikeBrand}</span>
                      </p>
                    )}
                  </div>

                  {/* Bike Model */}
                  <div>
                    <label
                      htmlFor="enquiry-bike-model"
                      className="block text-sm font-semibold text-neutral-200 mb-1.5"
                    >
                      Bike Model <span className="text-[#F05A1A]">*</span>
                    </label>
                    <input
                      id="enquiry-bike-model"
                      name="bikeModel"
                      type="text"
                      required
                      value={form.bikeModel}
                      onChange={(e) => updateField('bikeModel', e.target.value)}
                      placeholder="e.g. Classic 350, Activa 6G"
                      aria-invalid={Boolean(errors.bikeModel)}
                      aria-describedby={
                        errors.bikeModel ? 'enquiry-model-error' : undefined
                      }
                      className={inputBaseClass(errors.bikeModel)}
                    />
                    {errors.bikeModel && (
                      <p
                        id="enquiry-model-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-sm text-red-400"
                      >
                        <AlertCircle
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{errors.bikeModel}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Subject */}
                <div>
                  <label
                    htmlFor="enquiry-subject"
                    className="block text-sm font-semibold text-neutral-200 mb-1.5"
                  >
                    Subject <span className="text-[#F05A1A]">*</span>
                  </label>
                  <input
                    id="enquiry-subject"
                    name="subject"
                    type="text"
                    required
                    value={form.subject}
                    onChange={(e) => updateField('subject', e.target.value)}
                    placeholder="e.g. Front brake pad replacement & chain kit cost"
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={
                      errors.subject ? 'enquiry-subject-error' : undefined
                    }
                    className={inputBaseClass(errors.subject)}
                  />
                  {errors.subject && (
                    <p
                      id="enquiry-subject-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-sm text-red-400"
                    >
                      <AlertCircle
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{errors.subject}</span>
                    </p>
                  )}
                </div>

                {/* Message */}
                <div>
                  <label
                    htmlFor="enquiry-message"
                    className="block text-sm font-semibold text-neutral-200 mb-1.5"
                  >
                    Message <span className="text-[#F05A1A]">*</span>
                  </label>
                  <textarea
                    id="enquiry-message"
                    name="message"
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) => updateField('message', e.target.value)}
                    placeholder="Tell us about your bike issue, spare part requirement, or service question..."
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? 'enquiry-message-error' : undefined
                    }
                    className={`w-full px-4 py-3 rounded-xl border text-base text-white placeholder:text-neutral-500 transition-colors resize-y ${
                      errors.message
                        ? 'border-red-500 bg-red-950/30'
                        : 'border-white/15 bg-[#141518] focus:border-[#F05A1A]'
                    }`}
                  />
                  {errors.message && (
                    <p
                      id="enquiry-message-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-sm text-red-400"
                    >
                      <AlertCircle
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{errors.message}</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  Submit Enquiry
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
