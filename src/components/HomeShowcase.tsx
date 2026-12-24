import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Expand,
  ExternalLink,
  HeartHandshake,
  IndianRupee,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Wrench,
  X,
} from 'lucide-react';
import {
  BEFORE_AFTER_ITEMS,
  FAQ_ITEMS,
  GALLERY_ITEMS,
  GARAGE_CONFIG,
  REVIEWS,
  SERVICE_PACKAGES,
  SPECIAL_OFFERS,
  WHY_CHOOSE_US,
  buildWhatsAppUrl,
  formatRupees,
  loadCustomReviews,
  saveCustomReviews,
  type GalleryItem,
  type ReviewItem,
  type ServiceId,
  type WhyChooseUsItem,
} from '../data/garageData';
import RevealSection from './RevealSection';

interface HomeShowcaseProps {
  onBookService: (serviceId: ServiceId) => void;
}

const EXACT_WORKSHOP_ADDRESS = `${GARAGE_CONFIG.addressLine1}, ${GARAGE_CONFIG.addressLine2}`;
const GOOGLE_MAPS_EMBED_URL = `https://www.google.com/maps?q=${encodeURIComponent(EXACT_WORKSHOP_ADDRESS)}&z=16&output=embed`;
const OPEN_IN_MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(EXACT_WORKSHOP_ADDRESS)}`;
const GET_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(EXACT_WORKSHOP_ADDRESS)}`;

const SERVICE_REQUIRED_OPTIONS = [
  'General Service',
  'Engine & Clutch Repair',
  '4T Oil Change',
  'Brake Service',
  'Electrical & Battery Repair',
  'Tyre Replacement',
  'Spare Parts Enquiry',
  'Other',
] as const;

function WhyChooseIcon({ name }: { name: WhyChooseUsItem['iconName'] }) {
  switch (name) {
    case 'award':
      return <Award className="w-6 h-6" aria-hidden="true" />;
    case 'shield-check':
      return <ShieldCheck className="w-6 h-6" aria-hidden="true" />;
    case 'indian-rupee':
      return <IndianRupee className="w-6 h-6" aria-hidden="true" />;
    case 'clock':
      return <Clock className="w-6 h-6" aria-hidden="true" />;
    case 'heart-handshake':
      return <HeartHandshake className="w-6 h-6" aria-hidden="true" />;
    case 'wrench':
      return <Wrench className="w-6 h-6" aria-hidden="true" />;
  }
}

interface HomeEnquiryForm {
  customerName: string;
  phoneNumber: string;
  email: string;
  bikeBrand: string;
  bikeModel: string;
  serviceRequired: string;
  message: string;
}

type HomeEnquiryErrors = Partial<Record<keyof HomeEnquiryForm, string>>;

interface SubmittedHomeEnquiry extends HomeEnquiryForm {
  referenceId: string;
}

const INITIAL_ENQUIRY: HomeEnquiryForm = {
  customerName: '',
  phoneNumber: '',
  email: '',
  bikeBrand: '',
  bikeModel: '',
  serviceRequired: 'General Service',
  message: '',
};

export default function HomeShowcase({ onBookService }: HomeShowcaseProps) {
  // 1. About Us Read More state
  const [aboutExpanded, setAboutExpanded] = useState(false);

  // 4. Gallery filter, lightbox, and Before/After view state
  const galleryCategories = [
    'All',
    ...Array.from(new Set(GALLERY_ITEMS.map((item) => item.category))),
  ];
  const [activeCategory, setActiveCategory] = useState('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [beforeAfterModes, setBeforeAfterModes] = useState<
    Record<string, 'split' | 'before' | 'after'>
  >({});

  // 5. Customer Reviews + dynamic submission state
  const [customReviews, setCustomReviews] = useState<ReviewItem[]>(() =>
    loadCustomReviews()
  );
  const [reviewName, setReviewName] = useState('');
  const [reviewVehicle, setReviewVehicle] = useState('');
  const [reviewService, setReviewService] = useState('General Service');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewQuote, setReviewQuote] = useState('');
  const [reviewErrors, setReviewErrors] = useState<{
    name?: string;
    vehicle?: string;
    quote?: string;
  }>({});
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // 6. FAQ accordion state
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  // 8. Home Enquiry form state
  const [enquiry, setEnquiry] = useState<HomeEnquiryForm>(INITIAL_ENQUIRY);
  const [enquiryErrors, setEnquiryErrors] = useState<HomeEnquiryErrors>({});
  const [submittedEnquiry, setSubmittedEnquiry] =
    useState<SubmittedHomeEnquiry | null>(null);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem]);

  const filteredGallery =
    activeCategory === 'All'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === activeCategory);

  const allReviews = [...customReviews, ...REVIEWS];

  const handleReviewSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: { name?: string; vehicle?: string; quote?: string } = {};

    if (reviewName.trim().length < 2) {
      nextErrors.name = 'Please enter your name.';
    }
    if (reviewVehicle.trim().length < 2) {
      nextErrors.vehicle = 'Please enter your bike or scooter model.';
    }
    if (reviewQuote.trim().length < 10) {
      nextErrors.quote = 'Please share at least 10 characters of feedback.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setReviewErrors(nextErrors);
      setReviewSuccess(false);
      return;
    }

    const newReview: ReviewItem = {
      id: `user-rev-${Date.now()}`,
      name: reviewName.trim(),
      area: `${GARAGE_CONFIG.city} Rider`,
      vehicle: reviewVehicle.trim(),
      service: reviewService,
      rating: reviewRating,
      date: new Date().toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      }),
      quote: reviewQuote.trim(),
    };

    const updated = [newReview, ...customReviews];
    setCustomReviews(updated);
    saveCustomReviews(updated);
    setReviewName('');
    setReviewVehicle('');
    setReviewService('General Service');
    setReviewRating(5);
    setReviewQuote('');
    setReviewErrors({});
    setReviewSuccess(true);
  };

  const updateEnquiryField = <K extends keyof HomeEnquiryForm>(
    field: K,
    value: HomeEnquiryForm[K]
  ) => {
    setEnquiry((prev) => ({ ...prev, [field]: value }));
    if (enquiryErrors[field]) {
      setEnquiryErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleEnquirySubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: HomeEnquiryErrors = {};
    const phoneDigits = enquiry.phoneNumber
      .replace(/\D/g, '')
      .replace(/^91/, '');

    if (enquiry.customerName.trim().length < 2) {
      nextErrors.customerName = 'Please enter your full name.';
    }
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      nextErrors.phoneNumber = 'Enter a valid 10-digit mobile number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(enquiry.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (enquiry.bikeBrand.trim().length < 2) {
      nextErrors.bikeBrand = 'Please enter your bike brand.';
    }
    if (enquiry.bikeModel.trim().length < 1) {
      nextErrors.bikeModel = 'Please enter your bike model.';
    }
    if (enquiry.message.trim().length < 10) {
      nextErrors.message = 'Please enter at least 10 characters in your message.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setEnquiryErrors(nextErrors);
      return;
    }

    setEnquiryErrors({});
    setSubmittedEnquiry({
      ...enquiry,
      customerName: enquiry.customerName.trim(),
      phoneNumber: enquiry.phoneNumber.trim(),
      email: enquiry.email.trim(),
      bikeBrand: enquiry.bikeBrand.trim(),
      bikeModel: enquiry.bikeModel.trim(),
      message: enquiry.message.trim(),
      referenceId: `ENQ-${Math.floor(1000 + Math.random() * 9000)}`,
    });
  };

  return (
    <div className="bg-[#111214] text-white">
      {/* 1. ABOUT US */}
      <section
        id="about"
        className="bg-[#141518] py-14 sm:py-20 border-b border-white/10"
      >
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#1C1E22] shadow-2xl group">
                <img
                  src="/src/assets/images/gallery_bike_tuning_1797774040091.jpg"
                  alt="Motorcycle on hydraulic lift inside Pearl City Bike Care workshop"
                  loading="lazy"
                  className="w-full h-[300px] sm:h-[380px] object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#111214]/90 via-transparent to-transparent"
                />
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#141518]/90 backdrop-blur-md border border-white/10 px-4 py-3">
                  <div>
                    <p className="font-mono text-xl font-bold text-[#F05A1A] tabular-nums">
                      Est. {GARAGE_CONFIG.establishedYear}
                    </p>
                    <p className="text-xs text-neutral-300">
                      Serving Thoothukudi riders
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xl font-bold text-white tabular-nums">
                      {GARAGE_CONFIG.vehiclesServiced}
                    </p>
                    <p className="text-xs text-neutral-300">
                      Two-wheelers serviced
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-3">
                About Us
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-4">
                Precision Care for Every Scooter &amp; Motorcycle
              </h2>
              <p className="text-base text-neutral-300 leading-relaxed mb-4">
                Founded in {GARAGE_CONFIG.establishedYear} in{' '}
                {GARAGE_CONFIG.city}, {GARAGE_CONFIG.name} was built on a
                simple promise: deliver dealership-grade mechanical precision
                with honest, neighbourhood workshop pricing.
              </p>
              <p className="text-base text-neutral-400 leading-relaxed mb-6">
                Whether you ride a daily commuter scooter or a touring
                motorcycle, our certified mechanics diagnose the root cause,
                fit genuine OEM parts, and test-ride every bike before handover.
              </p>

              {aboutExpanded && (
                <div className="mb-6 rounded-xl bg-[#1C1E22] border border-white/10 p-5 space-y-3 text-sm text-neutral-300 leading-relaxed">
                  <p>
                    <strong className="text-white">
                      Our Quality Commitment:
                    </strong>{' '}
                    Every periodic service follows an 18-point safety checklist—covering
                    brake bite, drive chain alignment, battery charging output,
                    carburetor/FI tuning, and fastener torque verification.
                  </p>
                  <p>
                    <strong className="text-white">
                      Zero-Surprise Billing:
                    </strong>{' '}
                    Before replacing any worn component, we share the exact OEM
                    part price by phone or WhatsApp and return all old parts at
                    pickup.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAboutExpanded((prev) => !prev)}
                  aria-expanded={aboutExpanded}
                  className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <span>{aboutExpanded ? 'Show Less' : 'Read More'}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      aboutExpanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <Link
                  to="/services"
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  Explore All Services
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 2. WHY CHOOSE US */}
      <section
        id="why-choose-us"
        className="bg-[#111214] py-14 sm:py-20 border-b border-white/10"
      >
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-2">
              Why Choose Us
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
              Built Around Rider Trust &amp; Craftsmanship
            </h2>
            <p className="text-base text-neutral-400">
              Six reasons thousands of two-wheeler owners across Thoothukudi
              rely on our bays.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_US.map((feature) => (
              <article
                key={feature.id}
                className="group rounded-2xl bg-[#181A1E] border border-white/10 p-6 sm:p-7 transition-all duration-200 hover:-translate-y-1 hover:border-[#F05A1A]/50 hover:bg-[#1C1E22]"
              >
                <div className="w-12 h-12 rounded-xl bg-[#F05A1A]/15 text-[#F05A1A] flex items-center justify-center mb-5 transition-colors group-hover:bg-[#F05A1A] group-hover:text-white">
                  <WhyChooseIcon name={feature.iconName} />
                </div>
                <h3 className="font-display text-xl font-bold text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm sm:text-base text-neutral-400 leading-relaxed">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 3. SERVICE PACKAGES */}
      <section
        id="packages"
        className="bg-[#141518] py-14 sm:py-20 border-b border-white/10"
      >
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-2">
              Service Packages
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
              Transparent Two-Wheeler Packages
            </h2>
            <p className="text-base text-neutral-400">
              Estimated starting prices for standard commuter bikes and
              scooters. Final quote confirmed before work starts.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {SERVICE_PACKAGES.map((pkg) => (
              <article
                key={pkg.id}
                className={`rounded-2xl p-6 sm:p-8 flex flex-col transition-all duration-200 hover:-translate-y-1 ${
                  pkg.featured
                    ? 'bg-[#1C1E22] border-2 border-[#F05A1A] shadow-xl shadow-[#F05A1A]/10'
                    : 'bg-[#181A1E] border border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400">
                    <Clock className="w-3.5 h-3.5 text-[#F05A1A]" aria-hidden="true" />
                    {pkg.duration}
                  </span>
                  {pkg.badge && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F05A1A]/20 text-[#F5A07A] border border-[#F05A1A]/30">
                      {pkg.badge}
                    </span>
                  )}
                </div>

                <h3 className="font-display text-2xl font-extrabold text-white mb-2">
                  {pkg.name}
                </h3>
                <p className="text-sm text-neutral-400 leading-relaxed mb-6">
                  {pkg.subtitle}
                </p>

                <div className="pb-6 mb-6 border-b border-white/10">
                  <p className="text-xs uppercase tracking-wider text-neutral-400 mb-1">
                    Estimated Starting Price
                  </p>
                  <p className="font-mono text-4xl font-bold text-white tabular-nums">
                    {formatRupees(pkg.price)}
                    <span className="text-sm font-sans font-normal text-neutral-400 ml-1.5">
                      onwards
                    </span>
                  </p>
                </div>

                <ul className="space-y-3 mb-8 text-sm text-neutral-300">
                  {pkg.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check
                        className="w-4 h-4 text-[#F05A1A] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onBookService(pkg.serviceId)}
                  className={`mt-auto w-full min-h-[48px] px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                    pkg.featured
                      ? 'bg-[#F05A1A] hover:bg-[#D84B10] text-white'
                      : 'bg-white/10 hover:bg-[#F05A1A] text-white'
                  }`}
                >
                  Book Now
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 4. SPECIAL OFFERS */}
      <section
        id="offers"
        className="bg-[#111214] py-14 sm:py-20 border-b border-white/10"
      >
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-2">
                Special Offers
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Seasonal Workshop Deals
              </h2>
            </div>
            <p className="text-sm text-neutral-400 max-w-md">
              Save on periodic maintenance, brake safety, and multi-point health
              inspections when you book online.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SPECIAL_OFFERS.map((offer) => (
              <article
                key={offer.id}
                className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1E2025] to-[#16181C] border border-[#F05A1A]/30 p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-[#F05A1A]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300">
                      <Sparkles
                        className="w-3.5 h-3.5 text-[#F05A1A]"
                        aria-hidden="true"
                      />
                      {offer.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F05A1A] text-white text-xs font-bold">
                      <Tag className="w-3 h-3" aria-hidden="true" />
                      {offer.discountBadge}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-bold text-white mb-2">
                    {offer.title}
                  </h3>
                  <p className="text-sm text-neutral-300 leading-relaxed mb-4">
                    {offer.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <p className="text-xs text-neutral-400 mb-4">
                    {offer.validity}
                  </p>
                  <button
                    type="button"
                    onClick={() => onBookService(offer.serviceId)}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    Book Now
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 5. OUR WORK GALLERY & BEFORE/AFTER */}
      <section
        id="gallery"
        className="bg-[#141518] py-14 sm:py-20 border-b border-white/10"
      >
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-2">
                Our Work Gallery
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
                Inside Our Service Bays
              </h2>
              <p className="text-base text-neutral-400">
                Filter real servicing work across engines, brakes, electricals,
                tyres, and periodic maintenance.
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter gallery images by category"
              className="flex flex-wrap gap-2"
            >
              {galleryCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    activeCategory === category
                      ? 'bg-[#F05A1A] text-white'
                      : 'bg-[#1C1E22] text-neutral-300 border border-white/10 hover:text-white hover:border-white/25'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-14">
            {filteredGallery.map((item) => (
              <figure
                key={item.id}
                className="group relative overflow-hidden rounded-2xl bg-[#1C1E22] border border-white/10"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  aria-label={`View larger photo: ${item.title}`}
                  className="block w-full text-left relative aspect-[4/3]"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#F5A07A] mb-0.5">
                        {item.category}
                      </p>
                      <p className="font-display text-base sm:text-lg font-bold text-white leading-snug">
                        {item.title}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-lg bg-white/15 text-white flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Expand className="w-4 h-4" />
                    </span>
                  </figcaption>
                </button>
              </figure>
            ))}
          </div>

          {/* Before & After Comparison */}
          <div className="pt-10 border-t border-white/10">
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-2">
                Before &amp; After Servicing
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                Visible Mechanical Transformation
              </h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {BEFORE_AFTER_ITEMS.map((item) => {
                const mode = beforeAfterModes[item.id] ?? 'split';
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-[#181A1E] border border-white/10 p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div>
                        <p className="text-xs text-[#F5A07A] font-semibold">
                          {item.bike} · {item.category}
                        </p>
                        <h4 className="font-display text-lg font-bold text-white">
                          {item.title}
                        </h4>
                      </div>
                      <div
                        role="group"
                        aria-label={`View mode for ${item.title}`}
                        className="inline-flex rounded-lg bg-[#111214] p-1 border border-white/10 text-xs font-semibold"
                      >
                        {(['split', 'before', 'after'] as const).map((view) => (
                          <button
                            key={view}
                            type="button"
                            onClick={() =>
                              setBeforeAfterModes((prev) => ({
                                ...prev,
                                [item.id]: view,
                              }))
                            }
                            className={`px-2.5 py-1 rounded-md capitalize transition-colors ${
                              mode === view
                                ? 'bg-[#F05A1A] text-white'
                                : 'text-neutral-400 hover:text-white'
                            }`}
                          >
                            {view === 'split' ? 'Side by Side' : view}
                          </button>
                        ))}
                      </div>
                    </div>

                    {mode === 'split' ? (
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="relative rounded-xl overflow-hidden border border-white/10">
                          <img
                            src={item.beforeImage}
                            alt={`Before service: ${item.beforeLabel}`}
                            loading="lazy"
                            className="w-full h-44 sm:h-52 object-cover"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-black/80 text-xs font-bold text-neutral-200 border border-white/15">
                            Before
                          </span>
                        </div>
                        <div className="relative rounded-xl overflow-hidden border border-[#F05A1A]/40">
                          <img
                            src={item.afterImage}
                            alt={`After service: ${item.afterLabel}`}
                            loading="lazy"
                            className="w-full h-44 sm:h-52 object-cover"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-[#F05A1A] text-xs font-bold text-white">
                            After
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="relative rounded-xl overflow-hidden border border-white/10 mb-4">
                        <img
                          src={
                            mode === 'before'
                              ? item.beforeImage
                              : item.afterImage
                          }
                          alt={
                            mode === 'before'
                              ? item.beforeLabel
                              : item.afterLabel
                          }
                          loading="lazy"
                          className="w-full h-56 sm:h-64 object-cover"
                        />
                        <span
                          className={`absolute top-3 left-3 px-3 py-1 rounded-md text-xs font-bold ${
                            mode === 'after'
                              ? 'bg-[#F05A1A] text-white'
                              : 'bg-black/80 text-neutral-200 border border-white/15'
                          }`}
                        >
                          {mode === 'before'
                            ? `Before: ${item.beforeLabel}`
                            : `After: ${item.afterLabel}`}
                        </span>
                      </div>
                    )}

                    <p className="text-sm text-neutral-300 leading-relaxed">
                      {item.summary}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </RevealSection>

        {/* Gallery Lightbox Modal */}
        {lightboxItem && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxItem.title}
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-[#181A1E] rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
                <div>
                  <p className="text-xs text-[#F5A07A] font-medium">
                    {lightboxItem.category}
                  </p>
                  <h3 className="font-display text-lg font-bold text-white">
                    {lightboxItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label="Close photo preview"
                  className="min-h-[44px] min-w-[44px] rounded-xl text-neutral-300 hover:text-white hover:bg-white/10 inline-flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="bg-black">
                <img
                  src={lightboxItem.src}
                  alt={lightboxItem.alt}
                  className="w-full max-h-[70vh] object-contain"
                />
              </div>
              <p className="px-5 py-3.5 text-sm text-neutral-300">
                {lightboxItem.alt}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 6. CUSTOMER REVIEWS + FRONTEND REVIEW FORM */}
      <section
        id="reviews"
        className="bg-[#111214] py-14 sm:py-20 border-b border-white/10"
      >
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-2">
                Customer Reviews
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Trusted by {GARAGE_CONFIG.city} Riders
              </h2>
            </div>
            <p className="text-sm text-neutral-400">
              {allReviews.length} customer reviews shown ·{' '}
              {GARAGE_CONFIG.vehiclesServiced} two-wheelers serviced
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {allReviews.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl bg-[#181A1E] border border-white/10 p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-white/25"
              >
                <div>
                  <div className="flex items-center gap-1 mb-4">
                    <span className="sr-only">
                      Rated {review.rating} out of 5 stars
                    </span>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        aria-hidden="true"
                        className={`w-4 h-4 ${
                          i < review.rating
                            ? 'fill-[#F05A1A] text-[#F05A1A]'
                            : 'text-neutral-600'
                        }`}
                      />
                    ))}
                    <span className="ml-2 text-xs text-neutral-400">
                      {review.date}
                    </span>
                  </div>
                  <blockquote className="text-sm sm:text-base text-neutral-200 leading-relaxed mb-6">
                    “{review.quote}”
                  </blockquote>
                </div>

                <footer className="pt-4 border-t border-white/10">
                  <p className="font-display font-bold text-white">
                    {review.name}
                  </p>
                  <p className="text-xs sm:text-sm text-neutral-400">
                    {review.vehicle} · {review.service}
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {review.area}
                  </p>
                </footer>
              </article>
            ))}
          </div>

          {/* Frontend Review Submission Form */}
          <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-6 border-b border-white/10">
              <div>
                <h3 className="font-display text-xl font-bold text-white">
                  Share Your Service Experience
                </h3>
                <p className="text-sm text-neutral-400 mt-0.5">
                  Add a review below—it appears immediately in the reviews grid.
                </p>
              </div>
              <span className="text-xs text-neutral-400 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 self-start">
                Frontend preview (saved locally in browser; backend required to
                publish globally)
              </span>
            </div>

            {reviewSuccess && (
              <div
                role="status"
                aria-live="polite"
                className="mb-6 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 px-4 py-3 flex items-center gap-2.5 text-sm"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  Thank you! Your review has been added and saved locally in your
                  browser.
                </span>
              </div>
            )}

            <form onSubmit={handleReviewSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label
                    htmlFor="review-name"
                    className="block text-xs font-semibold text-neutral-300 mb-1.5"
                  >
                    Your Name *
                  </label>
                  <input
                    id="review-name"
                    type="text"
                    value={reviewName}
                    onChange={(e) => {
                      setReviewName(e.target.value);
                      if (reviewErrors.name) {
                        setReviewErrors((p) => ({ ...p, name: undefined }));
                      }
                    }}
                    placeholder="e.g. Arun Kumar"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
                  />
                  {reviewErrors.name && (
                    <p className="text-xs text-red-400 mt-1">
                      {reviewErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="review-vehicle"
                    className="block text-xs font-semibold text-neutral-300 mb-1.5"
                  >
                    Bike / Scooter Model *
                  </label>
                  <input
                    id="review-vehicle"
                    type="text"
                    value={reviewVehicle}
                    onChange={(e) => {
                      setReviewVehicle(e.target.value);
                      if (reviewErrors.vehicle) {
                        setReviewErrors((p) => ({ ...p, vehicle: undefined }));
                      }
                    }}
                    placeholder="e.g. TVS Apache RTR 160"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
                  />
                  {reviewErrors.vehicle && (
                    <p className="text-xs text-red-400 mt-1">
                      {reviewErrors.vehicle}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="review-service"
                    className="block text-xs font-semibold text-neutral-300 mb-1.5"
                  >
                    Service Taken
                  </label>
                  <select
                    id="review-service"
                    value={reviewService}
                    onChange={(e) => setReviewService(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                  >
                    {SERVICE_REQUIRED_OPTIONS.map((opt) => (
                      <option key={opt} value={opt} className="bg-[#111214]">
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-neutral-300 mb-1.5">
                    Star Rating
                  </span>
                  <div
                    role="group"
                    aria-label="Select star rating"
                    className="min-h-[44px] px-3 rounded-xl bg-[#111214] border border-white/15 flex items-center gap-1.5"
                  >
                    {[1, 2, 3, 4, 5].map((starValue) => (
                      <button
                        key={starValue}
                        type="button"
                        onClick={() => setReviewRating(starValue)}
                        aria-label={`${starValue} star${starValue > 1 ? 's' : ''}`}
                        className="p-1 rounded hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            starValue <= reviewRating
                              ? 'fill-[#F05A1A] text-[#F05A1A]'
                              : 'text-neutral-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-quote"
                  className="block text-xs font-semibold text-neutral-300 mb-1.5"
                >
                  Your Feedback *
                </label>
                <textarea
                  id="review-quote"
                  rows={3}
                  value={reviewQuote}
                  onChange={(e) => {
                    setReviewQuote(e.target.value);
                    if (reviewErrors.quote) {
                      setReviewErrors((p) => ({ ...p, quote: undefined }));
                    }
                  }}
                  placeholder="Tell other riders about the repair quality, pricing transparency, or turnaround time..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
                />
                {reviewErrors.quote && (
                  <p className="text-xs text-red-400 mt-1">
                    {reviewErrors.quote}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                Submit Review
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </RevealSection>
      </section>

      {/* 7. FAQ SECTION */}
      <section
        id="faq"
        className="bg-[#141518] py-14 sm:py-20 border-b border-white/10"
      >
        <RevealSection className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-2">
              Frequently Asked Questions
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Common Workshop Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`rounded-2xl border transition-colors ${
                    isOpen
                      ? 'bg-[#1C1E22] border-[#F05A1A]/50'
                      : 'bg-[#181A1E] border-white/10 hover:border-white/25'
                  }`}
                >
                  <h3>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenFaqId((prev) => (prev === faq.id ? null : faq.id))
                      }
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${faq.id}`}
                      className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 font-display text-base sm:text-lg font-bold text-white"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#F05A1A] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={`faq-panel-${faq.id}`}
                      className="px-5 sm:px-6 pb-5 text-sm sm:text-base text-neutral-300 leading-relaxed border-t border-white/10 pt-4"
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* 8. ENQUIRY SECTION */}
      <section
        id="enquiry"
        className="bg-[#111214] py-14 sm:py-20 border-b border-white/10"
      >
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-2">
                Quick Enquiry
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-4">
                Ask About Repairs, Parts or Pricing
              </h2>
              <p className="text-base text-neutral-300 leading-relaxed mb-6">
                Need OEM spare part availability, a custom engine repair quote,
                or advice for your two-wheeler? Send your bike details below or
                open our dedicated{' '}
                <Link
                  to="/enquiry"
                  className="text-[#F5A07A] underline underline-offset-4 hover:text-white"
                >
                  Enquiry page
                </Link>
                .
              </p>

              <div className="rounded-2xl bg-[#181A1E] border border-white/10 p-5 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail
                    className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs text-neutral-400">Workshop Email</p>
                    <a
                      href={`mailto:${GARAGE_CONFIG.email}`}
                      className="font-semibold text-white hover:text-[#F5A07A] break-all"
                    >
                      {GARAGE_CONFIG.email}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone
                    className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs text-neutral-400">Direct Phone</p>
                    <a
                      href={`tel:${GARAGE_CONFIG.phoneHref}`}
                      className="font-mono font-semibold text-white hover:text-[#F5A07A]"
                    >
                      {GARAGE_CONFIG.phoneDisplay}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-[#181A1E] border border-white/10 p-6 sm:p-8">
              {submittedEnquiry ? (
                <div role="status" aria-live="polite" className="py-2">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-white mb-2">
                    Enquiry Received ({submittedEnquiry.referenceId})
                  </h3>
                  <p className="text-sm sm:text-base text-neutral-300 leading-relaxed mb-5">
                    Thank you,{' '}
                    <strong className="text-white">
                      {submittedEnquiry.customerName}
                    </strong>
                    . Your enquiry for{' '}
                    <strong className="text-white">
                      {submittedEnquiry.bikeBrand} {submittedEnquiry.bikeModel}
                    </strong>{' '}
                    ({submittedEnquiry.serviceRequired}) has been validated on
                    the frontend.
                  </p>
                  <p className="text-xs text-neutral-400 bg-white/5 border border-white/10 rounded-xl px-4 py-3 mb-5">
                    Note: Automated email/database delivery requires backend
                    integration. You can send this enquiry directly via your
                    email app or WhatsApp below.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <a
                      href={`mailto:${GARAGE_CONFIG.email}?subject=${encodeURIComponent(
                        `[${submittedEnquiry.serviceRequired}] ${submittedEnquiry.bikeBrand} ${submittedEnquiry.bikeModel}`
                      )}&body=${encodeURIComponent(
                        `Name: ${submittedEnquiry.customerName}\nPhone: ${submittedEnquiry.phoneNumber}\nEmail: ${submittedEnquiry.email}\nBike: ${submittedEnquiry.bikeBrand} ${submittedEnquiry.bikeModel}\n\n${submittedEnquiry.message}`
                      )}`}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <Mail className="w-4 h-4" aria-hidden="true" />
                      Send via Email App
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedEnquiry(null);
                        setEnquiry(INITIAL_ENQUIRY);
                      }}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-neutral-200 text-sm font-semibold transition-colors"
                    >
                      New Enquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleEnquirySubmit}
                  noValidate
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="home-enq-name"
                        className="block text-xs font-semibold text-neutral-300 mb-1.5"
                      >
                        Customer Name *
                      </label>
                      <input
                        id="home-enq-name"
                        type="text"
                        value={enquiry.customerName}
                        onChange={(e) =>
                          updateEnquiryField('customerName', e.target.value)
                        }
                        placeholder="e.g. Karthik Raja"
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
                      />
                      {enquiryErrors.customerName && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-red-400">
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          {enquiryErrors.customerName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="home-enq-phone"
                        className="block text-xs font-semibold text-neutral-300 mb-1.5"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="home-enq-phone"
                        type="tel"
                        value={enquiry.phoneNumber}
                        onChange={(e) =>
                          updateEnquiryField('phoneNumber', e.target.value)
                        }
                        placeholder="e.g. 98765 43210"
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
                      />
                      {enquiryErrors.phoneNumber && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-red-400">
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          {enquiryErrors.phoneNumber}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="home-enq-email"
                        className="block text-xs font-semibold text-neutral-300 mb-1.5"
                      >
                        Email Address *
                      </label>
                      <input
                        id="home-enq-email"
                        type="email"
                        value={enquiry.email}
                        onChange={(e) =>
                          updateEnquiryField('email', e.target.value)
                        }
                        placeholder="e.g. rider@example.com"
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
                      />
                      {enquiryErrors.email && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-red-400">
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          {enquiryErrors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="home-enq-service"
                        className="block text-xs font-semibold text-neutral-300 mb-1.5"
                      >
                        Service Required *
                      </label>
                      <select
                        id="home-enq-service"
                        value={enquiry.serviceRequired}
                        onChange={(e) =>
                          updateEnquiryField('serviceRequired', e.target.value)
                        }
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white focus:border-[#F05A1A]"
                      >
                        {SERVICE_REQUIRED_OPTIONS.map((opt) => (
                          <option
                            key={opt}
                            value={opt}
                            className="bg-[#111214]"
                          >
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="home-enq-brand"
                        className="block text-xs font-semibold text-neutral-300 mb-1.5"
                      >
                        Bike Brand *
                      </label>
                      <input
                        id="home-enq-brand"
                        type="text"
                        value={enquiry.bikeBrand}
                        onChange={(e) =>
                          updateEnquiryField('bikeBrand', e.target.value)
                        }
                        placeholder="e.g. Honda, Yamaha, TVS"
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
                      />
                      {enquiryErrors.bikeBrand && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-red-400">
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          {enquiryErrors.bikeBrand}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="home-enq-model"
                        className="block text-xs font-semibold text-neutral-300 mb-1.5"
                      >
                        Bike Model *
                      </label>
                      <input
                        id="home-enq-model"
                        type="text"
                        value={enquiry.bikeModel}
                        onChange={(e) =>
                          updateEnquiryField('bikeModel', e.target.value)
                        }
                        placeholder="e.g. Activa 6G, Classic 350"
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
                      />
                      {enquiryErrors.bikeModel && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-red-400">
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          {enquiryErrors.bikeModel}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="home-enq-message"
                      className="block text-xs font-semibold text-neutral-300 mb-1.5"
                    >
                      Message *
                    </label>
                    <textarea
                      id="home-enq-message"
                      rows={3}
                      value={enquiry.message}
                      onChange={(e) =>
                        updateEnquiryField('message', e.target.value)
                      }
                      placeholder="Describe your bike problem, spare part need, or timing question..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#111214] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:border-[#F05A1A]"
                    />
                    {enquiryErrors.message && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-red-400">
                        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        {enquiryErrors.message}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[50px] px-6 py-3 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    Submit Enquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 9. CONTACT & LOCATION */}
      <section id="contact" className="bg-[#141518] py-14 sm:py-20">
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#F5A07A] mb-2">
                  Contact &amp; Location
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-4">
                  Visit Our Thoothukudi Workshop
                </h2>
                <p className="text-base text-neutral-300 leading-relaxed mb-8">
                  Drop by for a quick diagnostic check or pre-book your slot
                  online.
                </p>

                <address className="not-italic space-y-5 text-sm sm:text-base">
                  <div className="flex items-start gap-3.5">
                    <MapPin
                      className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-white">
                        {GARAGE_CONFIG.addressLine1}
                      </p>
                      <p className="text-neutral-300">
                        {GARAGE_CONFIG.addressLine2}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <Phone
                      className="w-5 h-5 text-[#F05A1A] shrink-0"
                      aria-hidden="true"
                    />
                    <a
                      href={`tel:${GARAGE_CONFIG.phoneHref}`}
                      className="font-mono tabular-nums text-white hover:text-[#F5A07A] transition-colors"
                    >
                      {GARAGE_CONFIG.phoneDisplay}
                    </a>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <Mail
                      className="w-5 h-5 text-[#F05A1A] shrink-0"
                      aria-hidden="true"
                    />
                    <a
                      href={`mailto:${GARAGE_CONFIG.email}`}
                      className="text-neutral-200 hover:text-[#F5A07A] transition-colors break-all"
                    >
                      {GARAGE_CONFIG.email}
                    </a>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <Clock
                      className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 text-sm">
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
              </div>

              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <a
                  href={GET_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Navigation className="w-4 h-4" aria-hidden="true" />
                  Get Directions
                </a>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-[#1F7A4D] hover:bg-[#18633E] text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col">
              <div className="relative w-full h-[340px] sm:h-[400px] lg:flex-1 lg:min-h-[420px] rounded-2xl overflow-hidden border border-white/10 bg-[#1E2025]">
                <iframe
                  title={`${GARAGE_CONFIG.name} — ${EXACT_WORKSHOP_ADDRESS}`}
                  src={GOOGLE_MAPS_EMBED_URL}
                  className="w-full h-full border-0"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400">
                <span>{EXACT_WORKSHOP_ADDRESS}</span>
                <a
                  href={OPEN_IN_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-200 hover:text-[#F5A07A] inline-flex items-center gap-1 font-semibold"
                >
                  Open in Google Maps
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>
    </div>
  );
}
