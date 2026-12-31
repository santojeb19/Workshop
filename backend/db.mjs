import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'workshop.db');
const SECRET_PATH = path.join(DATA_DIR, '.auth-secret');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function resolveAuthSecret() {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 24) {
    return process.env.AUTH_SECRET;
  }
  try {
    if (fs.existsSync(SECRET_PATH)) {
      const existing = fs.readFileSync(SECRET_PATH, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(SECRET_PATH, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(48).toString('hex');
  }
}

export const AUTH_SECRET = resolveAuthSecret();
export const AUTHORIZED_ADMIN_EMAIL = 'santojeb19@gmail.com';

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hexHash, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

export function normalizeVehicleNumber(value) {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function normalizePhoneDigits(value) {
  return String(value || '')
    .replace(/\D/g, '')
    .replace(/^91(?=\d{10}$)/, '');
}

const DEFAULT_SERVICES = [
  {
    id: 'engine-repair',
    title: 'Engine Repair',
    category: 'Engine & Mechanical',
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
    requiredParts: ['Clutch Plate Kit', 'Cylinder Head Gasket', '4T Engine Oil'],
    imageUrl: '/src/assets/images/bike_engine_repair.jpg',
    iconName: 'settings',
    sortOrder: 1,
  },
  {
    id: 'oil-change',
    title: 'Oil Change',
    category: 'Fluid & Lubrication',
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
    requiredParts: ['4T Synthetic Engine Oil 10W-40', 'OEM Oil Filter'],
    imageUrl: '/src/assets/images/bike_oil_change.jpg',
    iconName: 'droplets',
    sortOrder: 2,
  },
  {
    id: 'brake-service',
    title: 'Brake Service',
    category: 'Brakes & Safety',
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
    requiredParts: ['Front Disc Brake Pads', 'DOT 4 Brake Fluid'],
    imageUrl: '/src/assets/images/bike_brake_service.jpg',
    iconName: 'disc',
    sortOrder: 3,
  },
  {
    id: 'electrical-repair',
    title: 'Electrical Repair',
    category: 'Electrical & Battery',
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
    requiredParts: ['12V VRLA Bike Battery', 'Spark Plug Iridium'],
    imageUrl: '/src/assets/images/bike_electrical_repair.jpg',
    iconName: 'zap',
    sortOrder: 4,
  },
  {
    id: 'general-service',
    title: 'General Service',
    category: 'Periodic Maintenance',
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
    requiredParts: ['Air Filter Element', '4T Synthetic Engine Oil 10W-40', 'Chain Lube Spray'],
    imageUrl: '/src/assets/images/gallery_bike_tuning_1797774040091.jpg',
    iconName: 'wrench',
    sortOrder: 5,
  },
  {
    id: 'tyre-replacement',
    title: 'Tyre Replacement',
    category: 'Tyres & Wheels',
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
    requiredParts: ['Tubeless Rear Tyre 140/60-17', 'Tubeless Valve Stem'],
    imageUrl: '/src/assets/images/bike_tyre_replacement.jpg',
    iconName: 'circle-dot',
    sortOrder: 6,
  },
];

const DEFAULT_SETTINGS = {
  name: 'Pearl City Bike Care',
  city: 'Thoothukudi',
  state: 'Tamil Nadu',
  tagline: 'Two-Wheeler & Motorcycle Workshop',
  heroPitch:
    'Honest diagnostics, genuine OEM spare parts, and same-day turnaround for scooters, commuter bikes, and motorcycles across Thoothukudi.',
  phoneDisplay: '+91 84289 52505',
  phoneHref: '+918428952505',
  whatsappNumber: '918428952505',
  email: 'santojeb19@gmail.com',
  addressLine1: '61/7E, Mahal Rd, TMC Colony, Ezhil Nagar',
  addressLine2: 'Thoothukudi, Tamil Nadu 628002, India',
  hours: [
    { label: 'Monday – Saturday', time: '8:30 AM – 8:00 PM' },
    { label: 'Sunday', time: '9:30 AM – 2:00 PM' },
  ],
};

function ensureColumn(tableName, columnName, columnDef) {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
  if (!cols.some((c) => c.name === columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef};`);
  }
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      mobile TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      address TEXT NOT NULL DEFAULT '',
      profile_photo TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mechanics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      profile_photo TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      specialization TEXT NOT NULL,
      experience_years INTEGER NOT NULL DEFAULT 1,
      availability TEXT NOT NULL DEFAULT 'Available',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Periodic Maintenance',
      short_description TEXT NOT NULL,
      categories_json TEXT NOT NULL,
      starting_price_scooter INTEGER NOT NULL,
      starting_price_motorcycle INTEGER NOT NULL,
      duration TEXT NOT NULL,
      includes_json TEXT NOT NULL,
      required_parts_json TEXT NOT NULL DEFAULT '[]',
      image_url TEXT NOT NULL DEFAULT '/src/assets/images/hero_bike_workshop.jpg',
      icon_name TEXT NOT NULL DEFAULT 'wrench',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      customer_address TEXT NOT NULL DEFAULT '',
      vehicle_number TEXT NOT NULL DEFAULT '',
      bike_brand TEXT NOT NULL DEFAULT '',
      bike_type TEXT NOT NULL,
      bike_category TEXT NOT NULL DEFAULT 'motorcycle',
      bike_model TEXT NOT NULL,
      manufacturing_year TEXT NOT NULL DEFAULT '',
      kilometres_driven TEXT NOT NULL DEFAULT '',
      service_id TEXT NOT NULL,
      service_title TEXT NOT NULL,
      additional_problems TEXT NOT NULL DEFAULT '',
      estimated_min_price INTEGER NOT NULL DEFAULT 0,
      estimated_max_price INTEGER NOT NULL DEFAULT 0,
      final_price INTEGER NOT NULL DEFAULT 0,
      booking_date TEXT NOT NULL,
      preferred_time TEXT NOT NULL DEFAULT '9:00 AM – 11:00 AM',
      notes TEXT NOT NULL DEFAULT '',
      internal_notes TEXT NOT NULL DEFAULT '',
      assigned_mechanic_id INTEGER REFERENCES mechanics(id) ON DELETE SET NULL,
      assigned_mechanic_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Pending',
      payment_status TEXT NOT NULL DEFAULT 'Unpaid',
      bay TEXT NOT NULL DEFAULT 'Reception Queue',
      mechanic_note TEXT NOT NULL DEFAULT '',
      completed_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_parts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      brand TEXT NOT NULL,
      purchase_price INTEGER NOT NULL DEFAULT 0,
      selling_price INTEGER NOT NULL DEFAULT 0,
      quantity INTEGER NOT NULL DEFAULT 0,
      min_stock INTEGER NOT NULL DEFAULT 5,
      supplier_name TEXT NOT NULL DEFAULT '',
      last_updated TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_id INTEGER NOT NULL REFERENCES inventory_parts(id) ON DELETE CASCADE,
      booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
      quantity_used INTEGER NOT NULL,
      unit_price INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      used_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      booking_id INTEGER NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
      customer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      service_description TEXT NOT NULL,
      service_amount INTEGER NOT NULL DEFAULT 0,
      parts_charges INTEGER NOT NULL DEFAULT 0,
      labour_charges INTEGER NOT NULL DEFAULT 0,
      discount INTEGER NOT NULL DEFAULT 0,
      final_payable INTEGER NOT NULL DEFAULT 0,
      amount_paid INTEGER NOT NULL DEFAULT 0,
      remaining_balance INTEGER NOT NULL DEFAULT 0,
      payment_date TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT 'Cash',
      payment_status TEXT NOT NULL DEFAULT 'Unpaid',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount INTEGER NOT NULL,
      expense_date TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_email TEXT NOT NULL,
      admin_name TEXT NOT NULL DEFAULT 'Workshop Admin',
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL DEFAULT 'system',
      entity_id TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_id TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      mobile_number TEXT NOT NULL,
      email TEXT NOT NULL,
      bike_brand TEXT NOT NULL,
      bike_model TEXT NOT NULL,
      enquiry_type TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Non-destructive column migrations for existing databases
  ensureColumn('users', 'address', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('users', 'profile_photo', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('users', 'notes', `TEXT NOT NULL DEFAULT ''`);

  ensureColumn('services', 'category', `TEXT NOT NULL DEFAULT 'Periodic Maintenance'`);
  ensureColumn('services', 'required_parts_json', `TEXT NOT NULL DEFAULT '[]'`);
  ensureColumn(
    'services',
    'image_url',
    `TEXT NOT NULL DEFAULT '/src/assets/images/hero_bike_workshop.jpg'`
  );
  ensureColumn('services', 'is_active', `INTEGER NOT NULL DEFAULT 1`);

  ensureColumn('bookings', 'customer_address', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('bookings', 'bike_brand', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('bookings', 'manufacturing_year', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('bookings', 'kilometres_driven', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('bookings', 'additional_problems', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('bookings', 'internal_notes', `TEXT NOT NULL DEFAULT ''`);
  ensureColumn('bookings', 'assigned_mechanic_id', `INTEGER`);
  ensureColumn('bookings', 'assigned_mechanic_name', `TEXT NOT NULL DEFAULT ''`);
}

function seedInitialData() {
  const now = new Date().toISOString();
  const today = new Date();
  const isoDate = (offsetDays) => {
    const d = new Date(today.getTime() + offsetDays * 86400000);
    return d.toISOString().split('T')[0];
  };
  const isoDateTime = (offsetDays) => {
    const d = new Date(today.getTime() + offsetDays * 86400000);
    return d.toISOString();
  };

  // 1. Ensure the sole authorized workshop administrator account is configured
  const adminEmail = AUTHORIZED_ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD || 'PearlAdmin@2026';

  db.prepare(
    `DELETE FROM users WHERE role = 'admin' AND LOWER(email) != ?`
  ).run(adminEmail);

  const existingAdmin = db
    .prepare(`SELECT id, email FROM users WHERE LOWER(email) = ? LIMIT 1`)
    .get(adminEmail);

  if (!existingAdmin) {
    db.prepare(
      `INSERT INTO users (full_name, email, mobile, password_hash, role, address, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'admin', ?, ?, ?)`
    ).run(
      'Workshop Admin',
      adminEmail,
      '+91 84289 52505',
      hashPassword(adminPassword),
      '61/7E, Mahal Rd, Ezhil Nagar, Thoothukudi',
      now,
      now
    );
  } else if (process.env.ADMIN_PASSWORD) {
    db.prepare(
      `UPDATE users SET role = 'admin', password_hash = ?, updated_at = ? WHERE id = ?`
    ).run(hashPassword(adminPassword), now, existingAdmin.id);
  } else {
    db.prepare(
      `UPDATE users SET role = 'admin', updated_at = ? WHERE id = ?`
    ).run(now, existingAdmin.id);
  }

  // 2. Seed services if empty; otherwise enrich default services with category/image/parts if missing
  const serviceCount = db.prepare('SELECT COUNT(*) AS count FROM services').get();
  if (serviceCount.count === 0) {
    const insertService = db.prepare(`
      INSERT INTO services (
        id, title, category, short_description, categories_json,
        starting_price_scooter, starting_price_motorcycle,
        duration, includes_json, required_parts_json, image_url,
        icon_name, is_active, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);
    for (const svc of DEFAULT_SERVICES) {
      insertService.run(
        svc.id,
        svc.title,
        svc.category,
        svc.shortDescription,
        JSON.stringify(svc.categories),
        svc.startingPriceScooter,
        svc.startingPriceMotorcycle,
        svc.duration,
        JSON.stringify(svc.includes),
        JSON.stringify(svc.requiredParts),
        svc.imageUrl,
        svc.iconName,
        svc.sortOrder,
        now,
        now
      );
    }
  } else {
    const updateDefaults = db.prepare(`
      UPDATE services
      SET category = CASE WHEN category = 'Periodic Maintenance' AND id != 'general-service' THEN ? ELSE category END,
          image_url = CASE WHEN image_url = '/src/assets/images/hero_bike_workshop.jpg' THEN ? ELSE image_url END,
          required_parts_json = CASE WHEN required_parts_json = '[]' THEN ? ELSE required_parts_json END
      WHERE id = ?
    `);
    for (const svc of DEFAULT_SERVICES) {
      updateDefaults.run(
        svc.category,
        svc.imageUrl,
        JSON.stringify(svc.requiredParts),
        svc.id
      );
    }
  }

  // 3. Seed settings if missing
  const existingSettings = db
    .prepare(`SELECT key FROM settings WHERE key = 'workshop'`)
    .get();
  if (!existingSettings) {
    db.prepare(
      `INSERT INTO settings (key, value_json, updated_at) VALUES ('workshop', ?, ?)`
    ).run(JSON.stringify(DEFAULT_SETTINGS), now);
  }

  // 4. Seed mechanics if empty
  const mechanicCount = db.prepare('SELECT COUNT(*) AS count FROM mechanics').get();
  if (mechanicCount.count === 0) {
    const seedMechanics = [
      {
        name: 'Murugan S.',
        phone: '98421 11001',
        email: 'murugan.mech@pearlcitybikecare.in',
        specialization: 'Engine & Gearbox Specialist',
        experienceYears: 11,
        availability: 'Busy',
      },
      {
        name: 'Aravind K.',
        phone: '98421 11002',
        email: 'aravind.mech@pearlcitybikecare.in',
        specialization: 'Brakes, Suspension & Periodic Service',
        experienceYears: 7,
        availability: 'Available',
      },
      {
        name: 'Vigneshwaran P.',
        phone: '98421 11003',
        email: 'vignesh.mech@pearlcitybikecare.in',
        specialization: 'Electricals, FI & Scooter Diagnostics',
        experienceYears: 6,
        availability: 'Available',
      },
    ];
    const insertMech = db.prepare(`
      INSERT INTO mechanics (
        name, profile_photo, phone, email, specialization,
        experience_years, availability, is_active, created_at, updated_at
      ) VALUES (?, '', ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    for (const m of seedMechanics) {
      insertMech.run(
        m.name,
        m.phone,
        m.email,
        m.specialization,
        m.experienceYears,
        m.availability,
        now,
        now
      );
    }
  }

  // 5. Seed spare parts inventory if empty
  const partCount = db.prepare('SELECT COUNT(*) AS count FROM inventory_parts').get();
  if (partCount.count === 0) {
    const seedParts = [
      {
        partCode: 'SP-101',
        name: '4T Synthetic Engine Oil 10W-40 (1L)',
        category: 'Oils & Lubricants',
        brand: 'Motul',
        purchasePrice: 410,
        sellingPrice: 560,
        quantity: 28,
        minStock: 10,
        supplierName: 'Thoothukudi Auto Lubes',
      },
      {
        partCode: 'SP-102',
        name: 'OEM Oil Filter Element',
        category: 'Filters',
        brand: 'Yamaha / Honda OEM',
        purchasePrice: 95,
        sellingPrice: 150,
        quantity: 6,
        minStock: 8,
        supplierName: 'Madurai Genuine Spares',
      },
      {
        partCode: 'SP-103',
        name: 'Front Disc Brake Pads (Sintered)',
        category: 'Brakes',
        brand: 'Brembo / Nissin',
        purchasePrice: 280,
        sellingPrice: 450,
        quantity: 14,
        minStock: 6,
        supplierName: 'Madurai Genuine Spares',
      },
      {
        partCode: 'SP-104',
        name: '12V 5Ah VRLA Bike Battery',
        category: 'Electrical',
        brand: 'Amaron',
        purchasePrice: 1050,
        sellingPrice: 1450,
        quantity: 4,
        minStock: 5,
        supplierName: 'Pearl Power Distributors',
      },
      {
        partCode: 'SP-105',
        name: 'Clutch Plate Kit (4-Plate Set)',
        category: 'Engine & Clutch',
        brand: 'FCC OEM',
        purchasePrice: 680,
        sellingPrice: 980,
        quantity: 7,
        minStock: 4,
        supplierName: 'Madurai Genuine Spares',
      },
      {
        partCode: 'SP-106',
        name: 'Tubeless Rear Tyre 140/60-17',
        category: 'Tyres',
        brand: 'MRF Masseter',
        purchasePrice: 1850,
        sellingPrice: 2450,
        quantity: 3,
        minStock: 4,
        supplierName: 'Tirunelveli Tyre Hub',
      },
    ];
    const insertPart = db.prepare(`
      INSERT INTO inventory_parts (
        part_code, name, category, brand, purchase_price, selling_price,
        quantity, min_stock, supplier_name, last_updated, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of seedParts) {
      insertPart.run(
        p.partCode,
        p.name,
        p.category,
        p.brand,
        p.purchasePrice,
        p.sellingPrice,
        p.quantity,
        p.minStock,
        p.supplierName,
        isoDate(0),
        now
      );
    }
  }

  // 6. Seed sample customers & bookings if empty
  const bookingCount = db.prepare('SELECT COUNT(*) AS count FROM bookings').get();
  if (bookingCount.count === 0) {
    const sampleCustomers = [
      {
        fullName: 'Karthik Raja',
        email: 'karthik.r@example.com',
        mobile: '9842101122',
        address: '14, Millerpuram 2nd Street, Thoothukudi',
      },
      {
        fullName: 'Senthil Murugan',
        email: 'senthil.m@example.com',
        mobile: '9842103344',
        address: '88, Bryant Nagar Main Rd, Thoothukudi',
      },
      {
        fullName: 'Priya Natarajan',
        email: 'priya.n@example.com',
        mobile: '9842105566',
        address: '21, Cruzpuram, Thoothukudi',
      },
      {
        fullName: 'Muthu Selvam',
        email: 'muthu.s@example.com',
        mobile: '9842107788',
        address: '5, Ezhil Nagar, Thoothukudi',
      },
      {
        fullName: 'Anitha Krishnan',
        email: 'anitha.k@example.com',
        mobile: '9842109900',
        address: '32, Palayamkottai Road, Thoothukudi',
      },
    ];

    const customerIds = {};
    const insertCustomer = db.prepare(`
      INSERT OR IGNORE INTO users (full_name, email, mobile, password_hash, role, address, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'customer', ?, ?, ?)
    `);
    const findCustomer = db.prepare(`SELECT id FROM users WHERE email = ?`);

    for (const c of sampleCustomers) {
      insertCustomer.run(
        c.fullName,
        c.email,
        c.mobile,
        hashPassword('Rider@1234'),
        c.address,
        now,
        now
      );
      const row = findCustomer.get(c.email);
      customerIds[c.email] = row?.id ?? null;
    }

    const firstMech = db
      .prepare('SELECT id, name FROM mechanics ORDER BY id ASC LIMIT 1')
      .get();
    const secondMech = db
      .prepare('SELECT id, name FROM mechanics ORDER BY id ASC LIMIT 1 OFFSET 1')
      .get();

    const seedBookings = [
      {
        bookingCode: 'PB-2041',
        customerEmail: 'karthik.r@example.com',
        customerName: 'Karthik Raja',
        phone: '98421 01122',
        address: '14, Millerpuram 2nd Street, Thoothukudi',
        vehicleNumber: 'TN69BX4821',
        bikeBrand: 'Yamaha',
        bikeType: 'Commuter Bike (100–160cc)',
        bikeCategory: 'motorcycle',
        bikeModel: 'Yamaha FZ-S V3',
        year: '2022',
        km: '24,500 km',
        serviceId: 'engine-repair',
        serviceTitle: 'Engine Repair',
        additionalProblems: 'Clutch slip in 3rd gear',
        estimatedMinPrice: 1700,
        estimatedMaxPrice: 2150,
        finalPrice: 1850,
        bookingDate: isoDate(0),
        preferredTime: '11:00 AM – 1:00 PM',
        notes: 'Clutch slipping slightly in 3rd gear.',
        mechanicId: firstMech?.id ?? null,
        mechanicName: firstMech?.name ?? 'Murugan S.',
        status: 'In Progress',
        paymentStatus: 'Unpaid',
        bay: 'Bay 2 — Engine & Gearbox',
        mechanicNote:
          'Valve clearance adjusted and clutch assembly inspected. Installing genuine OEM clutch plates and fresh 4T synthetic oil now.',
        completedAt: null,
        createdAt: isoDateTime(-1),
      },
      {
        bookingCode: 'PB-2044',
        customerEmail: 'senthil.m@example.com',
        customerName: 'Senthil Murugan',
        phone: '98421 03344',
        address: '88, Bryant Nagar Main Rd, Thoothukudi',
        vehicleNumber: 'TN69CM1092',
        bikeBrand: 'Royal Enfield',
        bikeType: 'Cruiser / Touring Bike (350cc+)',
        bikeCategory: 'motorcycle',
        bikeModel: 'Royal Enfield Classic 350',
        year: '2021',
        km: '31,200 km',
        serviceId: 'general-service',
        serviceTitle: 'General Service',
        additionalProblems: 'Chain slack noise',
        estimatedMinPrice: 1100,
        estimatedMaxPrice: 1400,
        finalPrice: 1350,
        bookingDate: isoDate(0),
        preferredTime: '9:00 AM – 11:00 AM',
        notes: 'Full periodic service and chain tension check.',
        mechanicId: secondMech?.id ?? null,
        mechanicName: secondMech?.name ?? 'Aravind K.',
        status: 'Completed',
        paymentStatus: 'Paid',
        bay: 'Delivery Counter',
        mechanicNote:
          'Engine oil changed, drive chain lubricated and tightened, rear brake pads replaced. Road test passed.',
        completedAt: isoDateTime(0),
        createdAt: isoDateTime(-2),
      },
      {
        bookingCode: 'PB-2048',
        customerEmail: 'priya.n@example.com',
        customerName: 'Priya Natarajan',
        phone: '98421 05566',
        address: '21, Cruzpuram, Thoothukudi',
        vehicleNumber: 'TN69AK7740',
        bikeBrand: 'Honda',
        bikeType: 'Scooter (110–125cc)',
        bikeCategory: 'scooter',
        bikeModel: 'Honda Activa 6G',
        year: '2023',
        km: '11,800 km',
        serviceId: 'brake-service',
        serviceTitle: 'Brake Service',
        additionalProblems: 'Spongy front brake lever',
        estimatedMinPrice: 350,
        estimatedMaxPrice: 450,
        finalPrice: 400,
        bookingDate: isoDate(1),
        preferredTime: '2:00 PM – 4:00 PM',
        notes: 'Front brake lever feels spongy.',
        mechanicId: null,
        mechanicName: '',
        status: 'Pending',
        paymentStatus: 'Unpaid',
        bay: 'Reception Queue',
        mechanicNote:
          'Booking received. Queued for advisor bay slot confirmation.',
        completedAt: null,
        createdAt: isoDateTime(0),
      },
      {
        bookingCode: 'PB-2035',
        customerEmail: 'muthu.s@example.com',
        customerName: 'Muthu Selvam',
        phone: '98421 07788',
        address: '5, Ezhil Nagar, Thoothukudi',
        vehicleNumber: 'TN69DQ3319',
        bikeBrand: 'Royal Enfield',
        bikeType: 'Cruiser / Touring Bike (350cc+)',
        bikeCategory: 'motorcycle',
        bikeModel: 'Royal Enfield Meteor 350',
        year: '2022',
        km: '19,400 km',
        serviceId: 'engine-repair',
        serviceTitle: 'Engine Repair',
        additionalProblems: 'Tappet noise',
        estimatedMinPrice: 2400,
        estimatedMaxPrice: 3000,
        finalPrice: 2650,
        bookingDate: isoDate(-18),
        preferredTime: '9:00 AM – 11:00 AM',
        notes: 'Tappet adjustment and clutch cable swap.',
        mechanicId: firstMech?.id ?? null,
        mechanicName: firstMech?.name ?? 'Murugan S.',
        status: 'Completed',
        paymentStatus: 'Paid',
        bay: 'Delivery Counter',
        mechanicNote: 'Completed and road-tested.',
        completedAt: isoDateTime(-18),
        createdAt: isoDateTime(-19),
      },
      {
        bookingCode: 'PB-2029',
        customerEmail: 'anitha.k@example.com',
        customerName: 'Anitha Krishnan',
        phone: '98421 09900',
        address: '32, Palayamkottai Road, Thoothukudi',
        vehicleNumber: 'TN69BR8820',
        bikeBrand: 'TVS',
        bikeType: 'Scooter (110–125cc)',
        bikeCategory: 'scooter',
        bikeModel: 'TVS Jupiter 125',
        year: '2023',
        km: '14,100 km',
        serviceId: 'tyre-replacement',
        serviceTitle: 'Tyre Replacement',
        additionalProblems: 'Worn rear tread',
        estimatedMinPrice: 300,
        estimatedMaxPrice: 400,
        finalPrice: 1450,
        bookingDate: isoDate(-35),
        preferredTime: '4:00 PM – 6:00 PM',
        notes: 'Rear tubeless tyre replacement.',
        mechanicId: secondMech?.id ?? null,
        mechanicName: secondMech?.name ?? 'Aravind K.',
        status: 'Completed',
        paymentStatus: 'Paid',
        bay: 'Delivery Counter',
        mechanicNote: 'Fitted new tubeless rear tyre and valve stem.',
        completedAt: isoDateTime(-35),
        createdAt: isoDateTime(-36),
      },
      {
        bookingCode: 'PB-2021',
        customerEmail: 'karthik.r@example.com',
        customerName: 'Karthik Raja',
        phone: '98421 01122',
        address: '14, Millerpuram 2nd Street, Thoothukudi',
        vehicleNumber: 'TN69BX4821',
        bikeBrand: 'Yamaha',
        bikeType: 'Commuter Bike (100–160cc)',
        bikeCategory: 'motorcycle',
        bikeModel: 'Yamaha FZ-S V3',
        year: '2022',
        km: '20,100 km',
        serviceId: 'oil-change',
        serviceTitle: 'Oil Change',
        additionalProblems: '',
        estimatedMinPrice: 550,
        estimatedMaxPrice: 700,
        finalPrice: 650,
        bookingDate: isoDate(-65),
        preferredTime: '11:00 AM – 1:00 PM',
        notes: '4T synthetic oil top-up.',
        mechanicId: secondMech?.id ?? null,
        mechanicName: secondMech?.name ?? 'Aravind K.',
        status: 'Completed',
        paymentStatus: 'Paid',
        bay: 'Delivery Counter',
        mechanicNote: 'Synthetic oil replaced and filter cleaned.',
        completedAt: isoDateTime(-65),
        createdAt: isoDateTime(-66),
      },
    ];

    const insertBooking = db.prepare(`
      INSERT INTO bookings (
        booking_code, customer_id, customer_name, phone, email, customer_address,
        vehicle_number, bike_brand, bike_type, bike_category, bike_model,
        manufacturing_year, kilometres_driven,
        service_id, service_title, additional_problems,
        estimated_min_price, estimated_max_price, final_price,
        booking_date, preferred_time, notes, internal_notes,
        assigned_mechanic_id, assigned_mechanic_name,
        status, payment_status, bay, mechanic_note,
        completed_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const b of seedBookings) {
      insertBooking.run(
        b.bookingCode,
        customerIds[b.customerEmail] ?? null,
        b.customerName,
        b.phone,
        b.customerEmail,
        b.address,
        b.vehicleNumber,
        b.bikeBrand,
        b.bikeType,
        b.bikeCategory,
        b.bikeModel,
        b.year,
        b.km,
        b.serviceId,
        b.serviceTitle,
        b.additionalProblems,
        b.estimatedMinPrice,
        b.estimatedMaxPrice,
        b.finalPrice,
        b.bookingDate,
        b.preferredTime,
        b.notes,
        b.mechanicId,
        b.mechanicName,
        b.status,
        b.paymentStatus,
        b.bay,
        b.mechanicNote,
        b.completedAt,
        b.createdAt,
        b.completedAt || b.createdAt
      );
    }
  }

  // 7. Ensure every existing Paid/Completed booking has a matching confirmed payment record
  const paymentCount = db.prepare('SELECT COUNT(*) AS count FROM payments').get();
  if (paymentCount.count === 0) {
    const paidBookings = db
      .prepare(
        `SELECT * FROM bookings WHERE payment_status = 'Paid' OR status = 'Completed' ORDER BY id ASC`
      )
      .all();

    const insertPayment = db.prepare(`
      INSERT OR IGNORE INTO payments (
        invoice_number, booking_id, customer_id, customer_name,
        service_description, service_amount, parts_charges, labour_charges,
        discount, final_payable, amount_paid, remaining_balance,
        payment_date, payment_method, payment_status, notes,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let seq = 1001;
    for (const b of paidBookings) {
      const total = Number(b.final_price || b.estimated_min_price || 0);
      const parts = Math.round(total * 0.55);
      const labour = Math.max(0, total - parts);
      const isPaid = b.payment_status === 'Paid';
      const paidAmt = isPaid ? total : 0;
      const balance = Math.max(0, total - paidAmt);
      const invNo = `INV-${new Date().getFullYear()}-${seq++}`;
      const payDate = isPaid ? (b.completed_at || b.booking_date).slice(0, 10) : '';
      insertPayment.run(
        invNo,
        b.id,
        b.customer_id,
        b.customer_name,
        `${b.service_title} — ${b.bike_model}`,
        total,
        parts,
        labour,
        total,
        paidAmt,
        balance,
        payDate,
        isPaid ? 'UPI' : 'Cash',
        isPaid ? 'Paid' : 'Unpaid',
        'Synced workshop invoice',
        b.created_at,
        now
      );
    }
  }

  // 8. Seed initial workshop expenses if empty
  const expenseCount = db.prepare('SELECT COUNT(*) AS count FROM expenses').get();
  if (expenseCount.count === 0) {
    const seedExpenses = [
      {
        category: 'Workshop Rent',
        description: 'Monthly workshop bay & showroom lease',
        amount: 14000,
        expenseDate: isoDate(-3),
        paymentMethod: 'Bank Transfer',
      },
      {
        category: 'Electricity Bill',
        description: 'Compressor & hydraulic lift power bill',
        amount: 2850,
        expenseDate: isoDate(-5),
        paymentMethod: 'UPI',
      },
      {
        category: 'Spare Parts Purchase',
        description: 'Motul 4T oil & OEM brake pads restock',
        amount: 8400,
        expenseDate: isoDate(-7),
        paymentMethod: 'UPI',
      },
      {
        category: 'Mechanic Salary',
        description: 'Monthly mechanic payroll advance',
        amount: 18500,
        expenseDate: isoDate(-1),
        paymentMethod: 'Bank Transfer',
      },
    ];
    const insertExpense = db.prepare(`
      INSERT INTO expenses (category, description, amount, expense_date, payment_method, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const ex of seedExpenses) {
      insertExpense.run(
        ex.category,
        ex.description,
        ex.amount,
        ex.expenseDate,
        ex.paymentMethod,
        now,
        now
      );
    }
  }
}

initSchema();
seedInitialData();

export function mapServiceRow(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category || 'Periodic Maintenance',
    shortDescription: row.short_description,
    categories: JSON.parse(row.categories_json),
    startingPriceScooter: row.starting_price_scooter,
    startingPriceMotorcycle: row.starting_price_motorcycle,
    duration: row.duration,
    includes: JSON.parse(row.includes_json),
    requiredParts: JSON.parse(row.required_parts_json || '[]'),
    imageUrl: row.image_url || '/src/assets/images/hero_bike_workshop.jpg',
    iconName: row.icon_name,
    isActive: Boolean(row.is_active ?? 1),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapBookingRow(row) {
  return {
    id: row.id,
    bookingCode: row.booking_code,
    customerId: row.customer_id,
    customerName: row.customer_name,
    phone: row.phone,
    email: row.email,
    customerAddress: row.customer_address || '',
    vehicleNumber: row.vehicle_number,
    bikeBrand: row.bike_brand || '',
    bikeType: row.bike_type,
    bikeCategory: row.bike_category,
    bikeModel: row.bike_model,
    manufacturingYear: row.manufacturing_year || '',
    kilometresDriven: row.kilometres_driven || '',
    serviceId: row.service_id,
    serviceTitle: row.service_title,
    additionalProblems: row.additional_problems || '',
    estimatedMinPrice: row.estimated_min_price,
    estimatedMaxPrice: row.estimated_max_price,
    finalPrice: row.final_price,
    bookingDate: row.booking_date,
    preferredTime: row.preferred_time,
    notes: row.notes,
    internalNotes: row.internal_notes || '',
    assignedMechanicId: row.assigned_mechanic_id ?? null,
    assignedMechanicName: row.assigned_mechanic_name || '',
    status: row.status,
    paymentStatus: row.payment_status,
    bay: row.bay,
    mechanicNote: row.mechanic_note,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMechanicRow(row) {
  return {
    id: row.id,
    name: row.name,
    profilePhoto: row.profile_photo || '',
    phone: row.phone,
    email: row.email || '',
    specialization: row.specialization,
    experienceYears: row.experience_years,
    availability: row.availability,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapInventoryPartRow(row) {
  return {
    id: row.id,
    partCode: row.part_code,
    name: row.name,
    category: row.category,
    brand: row.brand,
    purchasePrice: row.purchase_price,
    sellingPrice: row.selling_price,
    quantity: row.quantity,
    minStock: row.min_stock,
    supplierName: row.supplier_name,
    lastUpdated: row.last_updated,
    createdAt: row.created_at,
    isLowStock: row.quantity <= row.min_stock,
  };
}

export function mapPaymentRow(row) {
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    bookingId: row.booking_id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    serviceDescription: row.service_description,
    serviceAmount: row.service_amount,
    partsCharges: row.parts_charges,
    labourCharges: row.labour_charges,
    discount: row.discount,
    finalPayable: row.final_payable,
    amountPaid: row.amount_paid,
    remainingBalance: row.remaining_balance,
    paymentDate: row.payment_date,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapExpenseRow(row) {
  return {
    id: row.id,
    category: row.category,
    description: row.description,
    amount: row.amount,
    expenseDate: row.expense_date,
    paymentMethod: row.payment_method,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function logAdminActivity({
  adminEmail,
  adminName = 'Workshop Admin',
  action,
  entityType = 'system',
  entityId = '',
  details = '',
}) {
  try {
    db.prepare(
      `INSERT INTO activity_logs (admin_email, admin_name, action, entity_type, entity_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      adminEmail || AUTHORIZED_ADMIN_EMAIL,
      adminName,
      action,
      entityType,
      String(entityId || ''),
      details,
      new Date().toISOString()
    );
  } catch {
    // Non-blocking audit insert
  }
}

export function getWorkshopSettings() {
  const row = db
    .prepare(`SELECT value_json FROM settings WHERE key = 'workshop'`)
    .get();
  if (!row) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(row.value_json) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
