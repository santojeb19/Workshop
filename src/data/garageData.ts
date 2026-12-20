/**
 * Easily editable sample content for your garage website.
 * Replace the brand name, contact details, prices, photos, reviews,
 * and sample service tracker records below with your real workshop info.
 */

export interface GarageConfig {
  /** Replace with your garage name (e.g. "[Garage Name]") */
  name: string;
  city: string;
  state: string;
  tagline: string;
  heroPitch: string;
  /** Sample Indian phone number (digits with country code for tel:/WhatsApp links) */
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  email: string;
  /** Sample workshop address — replace with your exact street address */
  addressLine1: string;
  addressLine2: string;
  pincode: string;
  landmark: string;
  /** Approximate Thoothukudi center — replace with your exact lat/lng pin */
  coordinates: {
    lat: number;
    lng: number;
  };
  hours: {
    label: string;
    time: string;
  }[];
  establishedYear: string;
  experienceYears: string;
  vehiclesServiced: string;
}

export const GARAGE_CONFIG: GarageConfig = {
  name: 'Pearl City Auto Care',
  city: 'Thoothukudi',
  state: 'Tamil Nadu',
  tagline: 'Car & Bike Repair Garage',
  heroPitch:
    'Honest diagnostics, genuine spare parts, and same-day turnaround for everyday cars and two-wheelers across Thoothukudi.',
  phoneDisplay: '+91 98421 00412',
  phoneHref: '+919842100412',
  whatsappNumber: '919842100412',
  whatsappGreeting:
    'Hi, I would like to enquire about a car or bike service at your Thoothukudi garage.',
  email: 'service@pearlcityautocare.in',
  addressLine1: '42, Palayamkottai Road, Millerpuram',
  addressLine2: 'Thoothukudi, Tamil Nadu',
  pincode: '628008',
  landmark: 'Near VOC College Bus Stop',
  coordinates: {
    lat: 8.798,
    lng: 78.1348,
  },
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

/** Workshop photo assets generated locally */
export const HERO_IMAGE =
  '/src/assets/images/hero_garage_workshop_1797774037935.jpg';

export type VehicleCategory = 'car' | 'bike';

export type ServiceId =
  | 'oil-change'
  | 'brake-repair'
  | 'tyre-battery'
  | 'ac-repair'
  | 'general-service';

export interface ServiceItem {
  id: ServiceId;
  title: string;
  shortDescription: string;
  vehicles: VehicleCategory[];
  startingPriceBike: number | null;
  startingPriceCar: number;
  duration: string;
  includes: string[];
  iconName: 'droplets' | 'disc' | 'battery-charging' | 'wind' | 'wrench';
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'oil-change',
    title: 'Oil Change',
    shortDescription:
      'Synthetic or mineral engine oil drain and refill with a new oil filter and level check.',
    vehicles: ['car', 'bike'],
    startingPriceBike: 499,
    startingPriceCar: 1499,
    duration: '45 mins',
    includes: ['Engine oil replacement', 'Filter check', 'Coolant & fluid top-up'],
    iconName: 'droplets',
  },
  {
    id: 'brake-repair',
    title: 'Brake Repair',
    shortDescription:
      'Brake pad and shoe replacement, disc skimming, caliper cleaning, and fluid bleeding.',
    vehicles: ['car', 'bike'],
    startingPriceBike: 399,
    startingPriceCar: 1199,
    duration: '1 – 2 hrs',
    includes: ['Pad / shoe inspection', 'Disc & drum cleaning', 'Brake fluid check'],
    iconName: 'disc',
  },
  {
    id: 'tyre-battery',
    title: 'Tyre & Battery',
    shortDescription:
      'Puncture fixes, wheel balancing, tubeless replacements, battery health load tests, and jump starts.',
    vehicles: ['car', 'bike'],
    startingPriceBike: 299,
    startingPriceCar: 799,
    duration: '45 mins',
    includes: ['Battery voltage load test', 'Tread & pressure check', 'Terminal cleaning'],
    iconName: 'battery-charging',
  },
  {
    id: 'ac-repair',
    title: 'AC Repair',
    shortDescription:
      'Car AC gas refill, leak detection, blower cleaning, cabin filter swap, and compressor checks.',
    vehicles: ['car'],
    startingPriceBike: null,
    startingPriceCar: 1299,
    duration: '2 – 3 hrs',
    includes: ['Refrigerant top-up', 'Pressure & leak test', 'Cabin filter inspection'],
    iconName: 'wind',
  },
  {
    id: 'general-service',
    title: 'General Service',
    shortDescription:
      'Complete periodic check-up covering engine tuning, filters, chain/belt tension, lights, and wash.',
    vehicles: ['car', 'bike'],
    startingPriceBike: 699,
    startingPriceCar: 2499,
    duration: '3 – 5 hrs',
    includes: ['40-point inspection', 'Air filter cleaning', 'Exterior wash & polish'],
    iconName: 'wrench',
  },
];

/** Vehicle options for the interactive Price Estimator & Booking form */
export interface VehicleOption {
  id: string;
  label: string;
  category: VehicleCategory;
  multiplier: number;
}

export const VEHICLE_OPTIONS: VehicleOption[] = [
  { id: 'scooter', label: 'Scooter (110–125cc)', category: 'bike', multiplier: 1.0 },
  { id: 'commuter-bike', label: 'Commuter Bike (100–160cc)', category: 'bike', multiplier: 1.15 },
  { id: 'cruiser-bike', label: 'Cruiser / Sports Bike (200cc+)', category: 'bike', multiplier: 1.55 },
  { id: 'hatchback', label: 'Hatchback / Compact Car', category: 'car', multiplier: 1.0 },
  { id: 'sedan', label: 'Sedan / Compact SUV', category: 'car', multiplier: 1.25 },
  { id: 'suv', label: 'Full-Size SUV / MUV', category: 'car', multiplier: 1.5 },
];

/** Service Tracker sample records — replaced dynamically when users book */
export type RepairStatus = 'Received' | 'In Progress' | 'Ready';

export interface TrackerRecord {
  vehicleNumber: string;
  jobId: string;
  vehicleModel: string;
  vehicleType: 'Car' | 'Bike';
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
    jobId: 'PC-2041',
    vehicleModel: 'Hyundai i20 Sportz',
    vehicleType: 'Car',
    ownerName: 'Karthik R.',
    service: 'AC Repair',
    status: 'In Progress',
    bay: 'Bay 2 — Cooling & Diagnostics',
    mechanicNote:
      'Leak test cleared. Refilling R134a refrigerant gas and replacing the cabin air filter now.',
    updatedAt: 'Today, 11:40 AM',
    estimatedReady: 'Today, 3:30 PM',
  },
  {
    vehicleNumber: 'TN69CM1092',
    jobId: 'PC-2044',
    vehicleModel: 'Royal Enfield Classic 350',
    vehicleType: 'Bike',
    ownerName: 'Senthil M.',
    service: 'General Service',
    status: 'Ready',
    bay: 'Delivery Counter',
    mechanicNote:
      'Oil changed, drive chain lubricated and tightened, rear brake pads replaced. Road test passed.',
    updatedAt: 'Today, 12:15 PM',
    estimatedReady: 'Ready for pickup',
  },
  {
    vehicleNumber: 'TN69AK7740',
    jobId: 'PC-2048',
    vehicleModel: 'Maruti Swift Dzire',
    vehicleType: 'Car',
    ownerName: 'Priya N.',
    service: 'Brake Repair',
    status: 'Received',
    bay: 'Bay 1 — Lift Inspection',
    mechanicNote:
      'Vehicle checked in. Wheel hub and front brake pads queued for measurement.',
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
    src: '/src/assets/images/hero_garage_workshop_1797774037935.jpg',
    alt: 'Main car and bike repair workshop bay at Pearl City Auto Care in Thoothukudi with hatchback on hydraulic lift and motorcycle on stand',
    title: 'Main Car & Bike Service Bay',
    category: 'Workshop',
    spanWide: true,
  },
  {
    id: 'oil-change',
    src: '/src/assets/images/gallery_engine_bay_1797774037728.jpg',
    alt: 'Technician pouring fresh synthetic engine oil into a modern car engine bay',
    title: 'Synthetic Engine Oil Service',
    category: 'Engine Care',
  },
  {
    id: 'brake-work',
    src: '/src/assets/images/gallery_brake_service_1797774035827.jpg',
    alt: 'Close-up of mechanic inspecting a car brake disc rotor and caliper with a torque wrench',
    title: 'Brake Rotor & Caliper Torque Check',
    category: 'Brakes',
  },
  {
    id: 'bike-tuning',
    src: '/src/assets/images/gallery_bike_tuning_1797774040091.jpg',
    alt: 'Motorcycle raised on a service lift while mechanic adjusts drive chain tension',
    title: 'Two-Wheeler Chain & Tune-Up',
    category: 'Bikes',
  },
  {
    id: 'tyre-bay',
    src: '/src/assets/images/gallery_tyre_bay_1797774038027.jpg',
    alt: 'Clean tyre storage rack and wheel balancing machine inside the alignment bay',
    title: 'Tyre Mounting & Wheel Balancing',
    category: 'Tyres',
  },
  {
    id: 'ac-diagnostics',
    src: '/src/assets/images/gallery_ac_diagnostics_1797774040577.jpg',
    alt: 'Manifold pressure gauges attached under a car hood for air conditioning diagnostics',
    title: 'Car AC Pressure & Gas Diagnostics',
    category: 'AC Repair',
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
    area: 'Millerpuram, Thoothukudi',
    vehicle: 'Maruti Baleno',
    service: 'AC Repair & Gas Refill',
    rating: 5,
    date: 'February 2026',
    quote:
      'My car AC stopped cooling in peak afternoon heat. They found a small valve leak within 20 minutes, showed me the pressure gauge reading, and had it ice cold by evening for half the showroom quote.',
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
    service: 'Brake & Chain Service',
    rating: 5,
    date: 'December 2025',
    quote:
      'Had a stubborn squeak in the front disc brake after another shop replaced the pads. Their mechanic cleaned the caliper pins, aligned the wheel properly, and solved it permanently.',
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
