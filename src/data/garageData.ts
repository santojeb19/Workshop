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

export type ServiceId =
  | 'engine-repair'
  | 'oil-change'
  | 'brake-service'
  | 'electrical-repair'
  | 'general-service'
  | 'tyre-replacement';

export interface ServiceItem {
  id: ServiceId;
  title: string;
  shortDescription: string;
  categories: BikeCategory[];
  startingPriceScooter: number;
  startingPriceMotorcycle: number;
  duration: string;
  includes: string[];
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
