/**
 * Workshop configuration, two-wheeler services, gallery items,
 * customer reviews, and sample service tracker records for Pearl City Bike Care.
 */

export interface GarageConfig {
  name: string;
  city: string;
  state: string;
  tagline: string;
  heroPitch: string;
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  pincode: string;
  landmark: string;
  hours: {
    label: string;
    time: string;
  }[];
  establishedYear: string;
  experienceYears: string;
  vehiclesServiced: string;
}

export const GARAGE_CONFIG: GarageConfig = {
  name: 'Pearl City Bike Care',
  city: 'Thoothukudi',
  state: 'Tamil Nadu',
  tagline: 'Two-Wheeler & Motorcycle Workshop',
  heroPitch:
    'Honest diagnostics, genuine OEM spare parts, and same-day turnaround for scooters, commuter bikes, and motorcycles across Thoothukudi.',
  phoneDisplay: '+91 84289 52505',
  phoneHref: '+918428952505',
  whatsappNumber: '918428952505',
  whatsappGreeting:
    'Hi, I would like to enquire about a bike or scooter service at Pearl City Bike Care in Thoothukudi.',
  email: 'santojeb19@gmail.com',
  addressLine1: '61/7E, Mahal Rd, TMC Colony, Ezhil Nagar',
  addressLine2: 'Thoothukudi, Tamil Nadu 628002, India',
  pincode: '',
  landmark: '',
  hours: [
    { label: 'Monday – Saturday', time: '8:30 AM – 8:00 PM' },
    { label: 'Sunday', time: '9:30 AM – 2:00 PM' },
  ],
  establishedYear: '2016',
  experienceYears: '10+',
  vehiclesServiced: '4,800+',
};

/** Helper to build a pre-filled WhatsApp chat URL */
export function buildWhatsAppUrl(customMessage?: string): string {
  const text = encodeURIComponent(
    customMessage ?? GARAGE_CONFIG.whatsappGreeting
  );
  return `https://wa.me/${GARAGE_CONFIG.whatsappNumber}?text=${text}`;
}

/** Motorcycle workshop photo assets */
export const HERO_IMAGE = '/src/assets/images/hero_bike_workshop.jpg';

export type BikeCategory = 'scooter' | 'motorcycle';

export type ServiceId = string;

export type BookingStatus =
  | 'Pending'
  | 'Approved'
  | 'In Progress'
  | 'Waiting for Spare Parts'
  | 'Completed'
  | 'Cancelled'
  | 'Rejected';

export type PaymentStatus = 'Paid' | 'Partially Paid' | 'Unpaid';
export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Online';

export interface BookingRecord {
  id: number;
  bookingCode: string;
  customerId: number | null;
  customerName: string;
  phone: string;
  email: string;
  customerAddress: string;
  vehicleNumber: string;
  bikeBrand: string;
  bikeType: string;
  bikeCategory: BikeCategory;
  bikeModel: string;
  manufacturingYear: string;
  kilometresDriven: string;
  serviceId: string;
  serviceTitle: string;
  additionalProblems: string;
  estimatedMinPrice: number;
  estimatedMaxPrice: number;
  finalPrice: number;
  bookingDate: string;
  preferredTime: string;
  notes: string;
  internalNotes: string;
  assignedMechanicId: number | null;
  assignedMechanicName: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  bay: string;
  mechanicNote: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MechanicRecord {
  id: number;
  name: string;
  profilePhoto: string;
  phone: string;
  email: string;
  specialization: string;
  experienceYears: number;
  availability: 'Available' | 'Busy' | 'On Leave' | 'Inactive' | string;
  isActive: boolean;
  assignedCount?: number;
  activeCount?: number;
  completedCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryPart {
  id: number;
  partCode: string;
  name: string;
  category: string;
  brand: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  minStock: number;
  supplierName: string;
  lastUpdated: string;
  createdAt: string;
  isLowStock: boolean;
}

export interface PaymentRecord {
  id: number;
  invoiceNumber: string;
  bookingId: number;
  bookingCode?: string;
  bikeModel?: string;
  vehicleNumber?: string;
  phone?: string;
  customerId: number | null;
  customerName: string;
  serviceDescription: string;
  serviceAmount: number;
  partsCharges: number;
  labourCharges: number;
  discount: number;
  finalPayable: number;
  amountPaid: number;
  remainingBalance: number;
  paymentDate: string;
  paymentMethod: PaymentMethod | string;
  paymentStatus: PaymentStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseRecord {
  id: number;
  category: string;
  description: string;
  amount: number;
  expenseDate: string;
  paymentMethod: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkshopSettings {
  name: string;
  city: string;
  state: string;
  tagline: string;
  heroPitch: string;
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  hours: {
    label: string;
    time: string;
  }[];
}

export interface ServiceItem {
  id: ServiceId;
  title: string;
  category?: string;
  shortDescription: string;
  categories: BikeCategory[];
  startingPriceScooter: number;
  startingPriceMotorcycle: number;
  duration: string;
  includes: string[];
  requiredParts?: string[];
  imageUrl?: string;
  isActive?: boolean;
  iconName:
    | 'settings'
    | 'droplets'
    | 'disc'
    | 'zap'
    | 'wrench'
    | 'circle-dot';
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'engine-repair',
    title: 'Engine Repair',
    shortDescription:
      'Valve clearance tuning, piston and cylinder inspection, clutch plate replacement, and timing chain service.',
    categories: ['scooter', 'motorcycle'],
    startingPriceScooter: 1299,
    startingPriceMotorcycle: 1499,
    duration: '3 – 6 hrs',
    includes: [
      'Compression & valve check',
      'Clutch & gearbox inspection',
      'Genuine OEM gaskets & seals',
    ],
    iconName: 'settings',
  },
  {
    id: 'oil-change',
    title: 'Oil Change',
    shortDescription:
      'Synthetic or mineral 4T engine oil drain and refill with oil filter cleaning and fluid level check.',
    categories: ['scooter', 'motorcycle'],
    startingPriceScooter: 449,
    startingPriceMotorcycle: 499,
    duration: '35 mins',
    includes: [
      '4T engine oil replacement',
      'Oil filter & strainer clean',
      'Coolant & drive check',
    ],
    iconName: 'droplets',
  },
  {
    id: 'brake-service',
    title: 'Brake Service',
    shortDescription:
      'Disc pad and drum shoe replacement, rotor cleaning, caliper servicing, and brake fluid bleeding.',
    categories: ['scooter', 'motorcycle'],
    startingPriceScooter: 349,
    startingPriceMotorcycle: 399,
    duration: '45 – 90 mins',
    includes: [
      'Pad & shoe replacement',
      'Caliper & rotor cleaning',
      'DOT brake fluid bleed',
    ],
    iconName: 'disc',
  },
  {
    id: 'electrical-repair',
    title: 'Electrical Repair',
    shortDescription:
      'Battery load testing, starter motor and stator checks, wiring harness diagnostics, and lighting fixes.',
    categories: ['scooter', 'motorcycle'],
    startingPriceScooter: 349,
    startingPriceMotorcycle: 399,
    duration: '1 – 2 hrs',
    includes: [
      'Battery voltage & charging test',
      'Wiring & relay diagnostics',
      'Starter & ignition check',
    ],
    iconName: 'zap',
  },
  {
    id: 'general-service',
    title: 'General Service',
    shortDescription:
      'Complete periodic two-wheeler tune-up covering air filter, spark plug, chain slack, cables, and wash.',
    categories: ['scooter', 'motorcycle'],
    startingPriceScooter: 599,
    startingPriceMotorcycle: 699,
    duration: '2 – 3 hrs',
    includes: [
      '32-point bike inspection',
      'Chain clean, lube & tension',
      'Air filter & spark plug service',
    ],
    iconName: 'wrench',
  },
  {
    id: 'tyre-replacement',
    title: 'Tyre Replacement',
    shortDescription:
      'Tubeless and tube-type tyre swaps, puncture sealing, wheel alignment, valve stems, and rim balancing.',
    categories: ['scooter', 'motorcycle'],
    startingPriceScooter: 299,
    startingPriceMotorcycle: 349,
    duration: '40 mins',
    includes: [
      'Front & rear tyre mounting',
      'Tubeless valve & puncture check',
      'Air pressure & rim truing',
    ],
    iconName: 'circle-dot',
  },
];

/** Two-wheeler options for the interactive Price Estimator & Booking form */
export interface VehicleOption {
  id: string;
  label: string;
  category: BikeCategory;
  multiplier: number;
}

export const VEHICLE_OPTIONS: VehicleOption[] = [
  {
    id: 'scooter',
    label: 'Scooter (110–125cc)',
    category: 'scooter',
    multiplier: 1.0,
  },
  {
    id: 'commuter-bike',
    label: 'Commuter Bike (100–160cc)',
    category: 'motorcycle',
    multiplier: 1.15,
  },
  {
    id: 'sports-bike',
    label: 'Street / Sports Bike (160–250cc)',
    category: 'motorcycle',
    multiplier: 1.35,
  },
  {
    id: 'cruiser-bike',
    label: 'Cruiser / Touring Bike (350cc+)',
    category: 'motorcycle',
    multiplier: 1.6,
  },
];

/** Service Tracker sample records — updated dynamically when riders book */
export type RepairStatus = 'Received' | 'In Progress' | 'Ready';

export interface TrackerRecord {
  vehicleNumber: string;
  jobId: string;
  vehicleModel: string;
  vehicleType: 'Scooter' | 'Motorcycle';
  ownerName: string;
  service: string;
  status: RepairStatus;
  bay: string;
  mechanicNote: string;
  updatedAt: string;
  estimatedReady: string;
}

export const INITIAL_TRACKER_RECORDS: TrackerRecord[] = [
  {
    vehicleNumber: 'TN69BX4821',
    jobId: 'PB-2041',
    vehicleModel: 'Yamaha FZ-S V3',
    vehicleType: 'Motorcycle',
    ownerName: 'Karthik R.',
    service: 'Engine Repair',
    status: 'In Progress',
    bay: 'Bay 2 — Engine & Gearbox',
    mechanicNote:
      'Valve clearance adjusted and clutch assembly inspected. Installing genuine OEM clutch plates and fresh 4T synthetic oil now.',
    updatedAt: 'Today, 11:40 AM',
    estimatedReady: 'Today, 4:30 PM',
  },
  {
    vehicleNumber: 'TN69CM1092',
    jobId: 'PB-2044',
    vehicleModel: 'Royal Enfield Classic 350',
    vehicleType: 'Motorcycle',
    ownerName: 'Senthil M.',
    service: 'General Service',
    status: 'Ready',
    bay: 'Delivery Counter',
    mechanicNote:
      'Engine oil changed, drive chain lubricated and tightened, rear brake pads replaced. Road test passed.',
    updatedAt: 'Today, 12:15 PM',
    estimatedReady: 'Ready for pickup',
  },
  {
    vehicleNumber: 'TN69AK7740',
    jobId: 'PB-2048',
    vehicleModel: 'Honda Activa 6G',
    vehicleType: 'Scooter',
    ownerName: 'Priya N.',
    service: 'Brake Service',
    status: 'Received',
    bay: 'Bay 1 — Lift Inspection',
    mechanicNote:
      'Scooter checked in. Front brake shoes, drum liner, and cable play queued for inspection.',
    updatedAt: 'Today, 12:30 PM',
    estimatedReady: 'Today, 5:00 PM',
  },
];

export interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  category: string;
  spanWide?: boolean;
}

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'main-bay',
    src: '/src/assets/images/hero_bike_workshop.jpg',
    alt: 'Two-wheeler repair workshop bays at Pearl City Bike Care in Thoothukudi with motorcycles on hydraulic lifts',
    title: 'Main Two-Wheeler Service Bays',
    category: 'Workshop',
    spanWide: true,
  },
  {
    id: 'engine-repair',
    src: '/src/assets/images/bike_engine_repair.jpg',
    alt: 'Technician inspecting and repairing a motorcycle engine cylinder head and gearbox on a clean lift',
    title: 'Engine & Clutch Overhaul',
    category: 'Engine Repair',
  },
  {
    id: 'oil-change',
    src: '/src/assets/images/bike_oil_change.jpg',
    alt: 'Mechanic pouring fresh synthetic 4T engine oil into a motorcycle crankcase',
    title: 'Synthetic 4T Oil Service',
    category: 'Oil Change',
  },
  {
    id: 'brake-work',
    src: '/src/assets/images/bike_brake_service.jpg',
    alt: 'Close-up of mechanic inspecting a motorcycle front disc brake rotor and caliper with a torque wrench',
    title: 'Disc Brake & Caliper Torque Check',
    category: 'Brake Service',
  },
  {
    id: 'electrical-diagnostics',
    src: '/src/assets/images/bike_electrical_repair.jpg',
    alt: 'Motorcycle technician testing battery voltage and wiring harness with diagnostic meter',
    title: 'Battery & Electrical Diagnostics',
    category: 'Electrical Repair',
  },
  {
    id: 'tyre-bay',
    src: '/src/assets/images/bike_tyre_replacement.jpg',
    alt: 'Clean motorcycle tyre rack and alloy wheel tyre mounting bay',
    title: 'Motorcycle Tyre Mounting & Balancing',
    category: 'Tyre Replacement',
  },
  {
    id: 'bike-tuning',
    src: '/src/assets/images/gallery_bike_tuning_1797774040091.jpg',
    alt: 'Motorcycle raised on a service lift while mechanic adjusts drive chain tension',
    title: 'Drive Chain & Periodic Tune-Up',
    category: 'General Service',
    spanWide: true,
  },
];

export interface ReviewItem {
  id: string;
  name: string;
  area: string;
  vehicle: string;
  service: string;
  rating: number;
  date: string;
  quote: string;
}

export const REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    name: 'Muthu Selvam',
    area: 'Ezhil Nagar, Thoothukudi',
    vehicle: 'Royal Enfield Classic 350',
    service: 'Engine & Clutch Overhaul',
    rating: 5,
    date: 'February 2026',
    quote:
      'My Classic 350 had a slipping clutch and tappet noise. They showed me the worn plates, fitted genuine OEM spares, and delivered the bike running smooth as new by evening.',
  },
  {
    id: 'rev-2',
    name: 'Anitha Krishnan',
    area: 'Bryant Nagar, Thoothukudi',
    vehicle: 'Honda Activa 6G',
    service: 'General Service',
    rating: 5,
    date: 'January 2026',
    quote:
      'I appreciate how transparent the billing is. They called before changing the brake shoes and returned the old parts in a bag. Picked up my scooter cleanly washed the same day.',
  },
  {
    id: 'rev-3',
    name: 'Praveen Raj',
    area: 'Palayamkottai Road, Thoothukudi',
    vehicle: 'Yamaha FZ-S',
    service: 'Brake & Tyre Replacement',
    rating: 5,
    date: 'December 2025',
    quote:
      'Had a stubborn squeak in the front disc brake and a worn rear tyre. Their mechanic cleaned the caliper pins, fitted a fresh tubeless tyre, and aligned the wheel properly.',
  },
];

export interface WhyChooseUsItem {
  id: string;
  title: string;
  description: string;
  iconName:
  | 'award'
  | 'shield-check'
  | 'indian-rupee'
  | 'clock'
  | 'heart-handshake'
  | 'wrench';
}

export const WHY_CHOOSE_US: WhyChooseUsItem[] = [
  {
    id: 'mechanics',
    title: 'Experienced Mechanics',
    description:
      'Factory-trained technicians with over 10 years of hands-on experience across scooters, commuter bikes, and 350cc+ motorcycles.',
    iconName: 'award',
  },
  {
    id: 'parts',
    title: 'Genuine Spare Parts',
    description:
      'Authentic OEM filters, 4T synthetic oils, brake pads, and cables—plus we return every replaced part for complete transparency.',
    iconName: 'shield-check',
  },
  {
    id: 'pricing',
    title: 'Affordable Pricing',
    description:
      'Honest upfront rupee estimates before any wrench turns. Zero hidden workshop charges or unnecessary part swaps.',
    iconName: 'indian-rupee',
  },
  {
    id: 'quick',
    title: 'Quick Service',
    description:
      'Dedicated hydraulic service bays keep turnaround fast—most periodic services and brake jobs finish the same day.',
    iconName: 'clock',
  },
  {
    id: 'satisfaction',
    title: 'Customer Satisfaction',
    description:
      '4,800+ bikes and scooters serviced in Thoothukudi with road-tested quality checks and clear phone updates.',
    iconName: 'heart-handshake',
  },
  {
    id: 'care',
    title: 'Professional Care',
    description:
      'Calibrated torque wrenches, digital battery diagnostics, and spotless bay cleanliness for every two-wheeler.',
    iconName: 'wrench',
  },
];

export interface ServicePackageItem {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  duration: string;
  serviceId: ServiceId;
  featured?: boolean;
  badge?: string;
  features: string[];
}

export const SERVICE_PACKAGES: ServicePackageItem[] = [
  {
    id: 'basic-service',
    name: 'Basic Service',
    subtitle: 'Essential oil & safety check for daily city commuters and scooters.',
    price: 599,
    duration: '1.5 – 2 hrs',
    serviceId: 'oil-change',
    features: [
      '4T engine oil drain & refill',
      'Air filter cleaning & spark plug check',
      'Front & rear brake adjustment',
      'Chain cleaning, tension & lubrication',
      'Tyre pressure & battery voltage check',
    ],
  },
  {
    id: 'standard-service',
    name: 'Standard Service',
    subtitle: 'Complete periodic maintenance for smooth mileage and crisp braking.',
    price: 1199,
    duration: '3 – 4 hrs',
    serviceId: 'general-service',
    featured: true,
    badge: 'Most Popular',
    features: [
      'Everything in Basic Service',
      'Genuine oil filter & air filter replacement',
      'Carburetor / throttle-body cleaning',
      'Clutch & accelerator cable lubrication',
      'Foam wash, polish & 18-point road test',
    ],
  },
  {
    id: 'premium-service',
    name: 'Premium Service',
    subtitle: 'Deep mechanical overhaul & full diagnostic care for high-mileage bikes.',
    price: 2199,
    duration: '5 – 6 hrs',
    serviceId: 'engine-repair',
    badge: 'Full Care',
    features: [
      'Everything in Standard Service',
      'Full synthetic 4T oil upgrade',
      'Brake caliper servicing & fluid flush',
      'Valve clearance (tappet) & timing inspection',
      'Electrical harness scan & fork oil check',
    ],
  },
];

export interface SpecialOfferItem {
  id: string;
  tag: string;
  title: string;
  discountBadge: string;
  description: string;
  validity: string;
  serviceId: ServiceId;
}

export const SPECIAL_OFFERS: SpecialOfferItem[] = [
  {
    id: 'offer-periodic',
    tag: 'Seasonal Service Offer',
    title: 'Complete Periodic Service + Free Foam Wash',
    discountBadge: '20% OFF Labour',
    description:
      'Book a Standard or Premium Service this month and get 20% off workshop labour plus complimentary chain lubrication and foam wash.',
    validity: 'Valid all week · Walk-in & online bookings',
    serviceId: 'general-service',
  },
  {
    id: 'offer-safety',
    tag: 'Monsoon & Highway Combo',
    title: 'Brake Safety & 4T Synthetic Oil Combo',
    discountBadge: 'Save ₹250',
    description:
      'Keep stopping power sharp in wet conditions with disc/drum brake cleaning, caliper pin greasing, and fresh 4T oil change.',
    validity: 'Applicable to scooters & motorcycles',
    serviceId: 'brake-service',
  },
  {
    id: 'offer-first-visit',
    tag: 'First-Time Rider Offer',
    title: 'Free 18-Point Bike Health & Battery Check',
    discountBadge: '₹0 Inspection',
    description:
      'New to Pearl City Bike Care? Ride in for a complimentary battery load test, tyre tread inspection, and upfront service quote.',
    validity: 'No obligation · Same-day slot available',
    serviceId: 'electrical-repair',
  },
];

export interface BeforeAfterItem {
  id: string;
  title: string;
  bike: string;
  category: string;
  beforeImage: string;
  afterImage: string;
  beforeLabel: string;
  afterLabel: string;
  summary: string;
}

export const BEFORE_AFTER_ITEMS: BeforeAfterItem[] = [
  {
    id: 'chain-overhaul',
    title: 'Drive Chain & Sprocket Restoration',
    bike: 'Yamaha FZ-S V3',
    category: 'General Service',
    beforeImage: '/src/assets/images/before_chain_service.jpg',
    afterImage: '/src/assets/images/after_chain_service.jpg',
    beforeLabel: 'Grimy, dry chain & slack tension',
    afterLabel: 'Degreased, tensioned & O-ring lubricated',
    summary:
      'Removed hardened road grit, restored correct 25mm chain slack, aligned rear axle, and applied ceramic chain lube.',
  },
  {
    id: 'engine-brake-overhaul',
    title: 'Caliper & Engine Bay Detailing',
    bike: 'Royal Enfield Classic 350',
    category: 'Brake Service',
    beforeImage: '/src/assets/images/bike_engine_repair.jpg',
    afterImage: '/src/assets/images/bike_brake_service.jpg',
    beforeLabel: 'Oil-stained casing & glazed brake pads',
    afterLabel: 'Torqued caliper pins & clean rotor bite',
    summary:
      'Replaced worn clutch & brake components with genuine OEM spares and torqued every fastener to factory specification.',
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-duration',
    question: 'How long does bike servicing take?',
    answer:
      'Routine oil changes and brake adjustments take 1 to 2 hours. A full Standard periodic service typically finishes in 3 to 4 hours, while major engine or clutch overhauls are completed within 1 to 2 days depending on spare part availability.',
  },
  {
    id: 'faq-parts',
    question: 'Do you provide genuine spare parts?',
    answer:
      'Yes. We fit 100% genuine OEM spare parts (Honda, TVS, Hero, Bajaj, Yamaha, Suzuki, Royal Enfield) and branded 4T synthetic oils. We always show and return your old replaced parts at delivery for complete transparency.',
  },
  {
    id: 'faq-booking',
    question: 'Can I book an appointment online?',
    answer:
      'Yes! Use our Book Service page to reserve a preferred date and service type in under a minute. No advance online payment is required—our service advisor confirms your bay slot by phone or WhatsApp.',
  },
  {
    id: 'faq-brands',
    question: 'Which bike brands do you service?',
    answer:
      'We service all major Indian and global two-wheeler brands including Hero, Honda, TVS, Bajaj, Yamaha, Suzuki, Royal Enfield, KTM, and scooters like Activa, Jupiter, Access, and Ntorq.',
  },
  {
    id: 'faq-status',
    question: 'How can I check my service status?',
    answer:
      'Visit the Track page from the main navigation bar and enter your bike registration number (for example, TN-69-BX-4821) to view real-time repair stages (Received, In Progress, or Ready) and mechanic notes.',
  },
];

export const REVIEWS_STORAGE_KEY = 'pearl_city_bike_care_reviews_v1';

export const ESTIMATE_SESSION_KEY = 'pcbc_selected_estimate';

export interface SavedEstimateData {
  vehicleId: string;
  vehicleLabel: string;
  vehicleCategory: BikeCategory;
  serviceId: ServiceId;
  serviceTitle: string;
  duration: string;
  minPrice: number;
  maxPrice: number;
  partsEstimate: number;
  labourEstimate: number;
  savedAt: string;
}

export function calculateServiceEstimate(
  vehicleId: string,
  serviceId: ServiceId,
  servicesList: ServiceItem[] = SERVICES
): SavedEstimateData {
  const selectedVehicle =
    VEHICLE_OPTIONS.find((v) => v.id === vehicleId) ?? VEHICLE_OPTIONS[1];
  const compatibleServices = servicesList.filter((s) =>
    s.categories.includes(selectedVehicle.category)
  );
  const activeService =
    compatibleServices.find((s) => s.id === serviceId) ??
    compatibleServices[0] ??
    SERVICES[0];

  const base =
    selectedVehicle.category === 'scooter'
      ? activeService.startingPriceScooter
      : activeService.startingPriceMotorcycle;

  const adjustedBase =
    Math.round((base * selectedVehicle.multiplier) / 50) * 50;
  const highEstimate = Math.round((adjustedBase * 1.25) / 50) * 50;
  const partsShare = Math.round((adjustedBase * 0.6) / 50) * 50;
  const labourShare = Math.max(150, adjustedBase - partsShare);

  return {
    vehicleId: selectedVehicle.id,
    vehicleLabel: selectedVehicle.label,
    vehicleCategory: selectedVehicle.category,
    serviceId: activeService.id,
    serviceTitle: activeService.title,
    duration: activeService.duration,
    minPrice: adjustedBase,
    maxPrice: highEstimate,
    partsEstimate: partsShare,
    labourEstimate: labourShare,
    savedAt: new Date().toISOString(),
  };
}

export function saveEstimateToSession(
  vehicleId: string,
  serviceId: ServiceId,
  servicesList: ServiceItem[] = SERVICES
): SavedEstimateData {
  const estimateData = calculateServiceEstimate(
    vehicleId,
    serviceId,
    servicesList
  );
  try {
    window.sessionStorage.setItem(
      ESTIMATE_SESSION_KEY,
      JSON.stringify(estimateData)
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
  return estimateData;
}

export function loadCustomReviews(): ReviewItem[] {
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ReviewItem[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomReviews(reviews: ReviewItem[]): void {
  try {
    window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/** Currency formatter for Indian Rupees (₹) */
export function formatRupees(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Normalise vehicle plate input for consistent lookup (e.g. "tn 69 bx-4821" -> "TN69BX4821") */
export function normalizeVehicleNumber(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
