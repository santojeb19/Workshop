import crypto from 'node:crypto';
import express from 'express';
import {
  AUTH_SECRET,
  AUTHORIZED_ADMIN_EMAIL,
  db,
  getWorkshopSettings,
  hashPassword,
  logAdminActivity,
  mapBookingRow,
  mapExpenseRow,
  mapInventoryPartRow,
  mapMechanicRow,
  mapPaymentRow,
  mapServiceRow,
  normalizePhoneDigits,
  normalizeVehicleNumber,
  verifyPassword,
} from './db.mjs';

const CUSTOMER_COOKIE = 'pcbc_customer_token';
const ADMIN_COOKIE = 'pcbc_admin_token';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const VALID_BOOKING_STATUSES = [
  'Pending',
  'Approved',
  'In Progress',
  'Waiting for Spare Parts',
  'Completed',
  'Cancelled',
  'Rejected',
];
const VALID_PAYMENT_STATUSES = ['Paid', 'Partially Paid', 'Unpaid'];
const VALID_PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Online'];
const VALID_BIKE_CATEGORIES = ['scooter', 'motorcycle'];
const VALID_ICON_NAMES = [
  'settings',
  'droplets',
  'disc',
  'zap',
  'wrench',
  'circle-dot',
];
const WORKSHOP_TIME_SLOTS = [
  '9:00 AM – 11:00 AM',
  '11:00 AM – 1:00 PM',
  '2:00 PM – 4:00 PM',
  '4:00 PM – 6:00 PM',
];

function signToken(payload) {
  const data = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function setAuthCookie(res, name, token) {
  const isProd = process.env.NODE_ENV === 'production';
  const attrs = [
    `${name}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${TOKEN_TTL_SECONDS}`,
  ];
  if (isProd) attrs.push('Secure');
  const existing = res.getHeader('Set-Cookie');
  const next = Array.isArray(existing)
    ? [...existing, attrs.join('; ')]
    : existing
      ? [String(existing), attrs.join('; ')]
      : [attrs.join('; ')];
  res.setHeader('Set-Cookie', next);
}

function clearAuthCookie(res, name) {
  const attrs = [
    `${name}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  const existing = res.getHeader('Set-Cookie');
  const next = Array.isArray(existing)
    ? [...existing, attrs.join('; ')]
    : existing
      ? [String(existing), attrs.join('; ')]
      : [attrs.join('; ')];
  res.setHeader('Set-Cookie', next);
}

function getAuthenticatedUser(req, cookieName) {
  const cookies = parseCookies(req);
  const rawToken = cookies[cookieName];
  const decoded = verifyToken(rawToken);
  if (!decoded || !decoded.sub) return null;
  const user = db
    .prepare(
      `SELECT id, full_name, email, mobile, role, address, profile_photo, created_at FROM users WHERE id = ?`
    )
    .get(decoded.sub);
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    address: user.address || '',
    profilePhoto: user.profile_photo || '',
    createdAt: user.created_at,
  };
}

function isAuthorizedAdminUser(user) {
  return Boolean(
    user &&
      user.role === 'admin' &&
      String(user.email || '').trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL
  );
}

function requireAdmin(req, res, next) {
  const admin = getAuthenticatedUser(req, ADMIN_COOKIE);
  if (!isAuthorizedAdminUser(admin)) {
    return res
      .status(401)
      .json({ error: 'Authorized admin authentication required.' });
  }
  req.admin = admin;
  return next();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

function isValidIndianMobile(phone) {
  return /^[6-9]\d{9}$/.test(normalizePhoneDigits(phone));
}

function slugifyServiceId(title) {
  const base = String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `service-${Date.now()}`;
}

function generateUniqueBookingCode() {
  for (let i = 0; i < 10; i += 1) {
    const code = `PB-${Math.floor(2100 + Math.random() * 7800)}`;
    const exists = db
      .prepare('SELECT id FROM bookings WHERE booking_code = ?')
      .get(code);
    if (!exists) return code;
  }
  return `PB-${String(Date.now()).slice(-5)}`;
}

function generateUniqueInvoiceNumber() {
  const year = new Date().getFullYear();
  for (let i = 0; i < 10; i += 1) {
    const num = `INV-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
    const exists = db
      .prepare('SELECT id FROM payments WHERE invoice_number = ?')
      .get(num);
    if (!exists) return num;
  }
  return `INV-${year}-${String(Date.now()).slice(-5)}`;
}

function buildEstimateForService(serviceRow, bikeTypeLabel, bikeCategoryInput) {
  const label = String(bikeTypeLabel || '');
  const category =
    bikeCategoryInput === 'scooter' || label.toLowerCase().includes('scooter')
      ? 'scooter'
      : 'motorcycle';
  let multiplier = 1.15;
  if (category === 'scooter') multiplier = 1.0;
  else if (
    label.includes('160–250') ||
    label.includes('160-250') ||
    label.toLowerCase().includes('sports')
  ) {
    multiplier = 1.35;
  } else if (label.includes('350') || label.toLowerCase().includes('cruiser')) {
    multiplier = 1.6;
  }

  const base =
    category === 'scooter'
      ? serviceRow.starting_price_scooter
      : serviceRow.starting_price_motorcycle;
  const minPrice = Math.round((base * multiplier) / 50) * 50;
  const maxPrice = Math.round((minPrice * 1.25) / 50) * 50;
  return { category, minPrice, maxPrice };
}

function computeConfirmedRevenueStats() {
  const payments = db.prepare('SELECT * FROM payments').all().map(mapPaymentRow);
  const bookings = db.prepare('SELECT * FROM bookings').all().map(mapBookingRow);
  const expenses = db.prepare('SELECT * FROM expenses').all().map(mapExpenseRow);

  const totalRevenue = payments.reduce(
    (sum, p) => sum + (Number(p.amountPaid) || 0),
    0
  );

  // Pending payments: remaining balances on invoices + unbilled active/completed bookings
  const paymentByBookingId = new Map(payments.map((p) => [p.bookingId, p]));
  let pendingPayments = payments.reduce(
    (sum, p) => sum + Math.max(0, Number(p.remainingBalance) || 0),
    0
  );
  for (const b of bookings) {
    if (
      b.status !== 'Cancelled' &&
      b.status !== 'Rejected' &&
      !paymentByBookingId.has(b.id)
    ) {
      pendingPayments += Number(b.finalPrice || b.estimatedMinPrice || 0);
    }
  }

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthlyExpenses = expenses
    .filter((e) => String(e.expenseDate || '').startsWith(currentMonth))
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const totalExpenses = expenses.reduce(
    (sum, e) => sum + (Number(e.amount) || 0),
    0
  );

  return {
    payments,
    bookings,
    expenses,
    totalRevenue,
    pendingPayments,
    monthlyExpenses,
    totalExpenses,
    netProfit: totalRevenue - totalExpenses,
  };
}

export function createApiApp() {
  const app = express();

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:3000';
    if (
      origin &&
      (origin === allowedOrigin || origin.startsWith('http://localhost:'))
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization'
      );
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, PUT, PATCH, DELETE, OPTIONS'
      );
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });

  app.use(express.json({ limit: '512kb' }));

  /* =========================================================
     HEALTH CHECK
  ========================================================= */
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'Pearl City Bike Care API' });
  });

  /* =========================================================
     PUBLIC SERVICES & WORKSHOP SETTINGS
  ========================================================= */
  app.get('/api/services', (_req, res) => {
    const rows = db
      .prepare(
        'SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC, title ASC'
      )
      .all();
    res.json({ services: rows.map(mapServiceRow) });
  });

  app.get('/api/settings', (_req, res) => {
    res.json({ settings: getWorkshopSettings() });
  });

  /* =========================================================
     CUSTOMER AUTHENTICATION
  ========================================================= */
  app.post('/api/auth/register', (req, res) => {
    const fullName = String(req.body?.fullName || '').trim();
    const mobile = String(req.body?.mobile || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const address = String(req.body?.address || '').trim();

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!isValidIndianMobile(mobile)) {
      return res
        .status(400)
        .json({ error: 'Enter a valid 10-digit Indian mobile number.' });
    }
    if (!isValidEmail(email)) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid email address.' });
    }
    if (email === AUTHORIZED_ADMIN_EMAIL) {
      return res.status(403).json({
        error: 'This email is reserved for the workshop administrator.',
      });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE LOWER(email) = ?')
      .get(email);
    if (existing) {
      return res.status(409).json({
        error:
          'An account with this email already exists. Please sign in.',
      });
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO users (full_name, email, mobile, password_hash, role, address, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'customer', ?, ?, ?)`
      )
      .run(fullName, email, mobile, hashPassword(password), address, now, now);

    const user = {
      id: Number(info.lastInsertRowid),
      fullName,
      email,
      mobile,
      address,
      role: 'customer',
    };

    const token = signToken({ sub: user.id, role: 'customer' });
    setAuthCookie(res, CUSTOMER_COOKIE, token);
    return res.status(201).json({ user });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || password.length < 6) {
      return res.status(400).json({
        error: 'Valid email and password (min 6 characters) are required.',
      });
    }

    const row = db
      .prepare(
        `SELECT id, full_name, email, mobile, address, password_hash, role FROM users WHERE LOWER(email) = ? AND role = 'customer'`
      )
      .get(email);

    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({
        error:
          'Invalid email or password. New rider? Create an account below.',
      });
    }

    const user = {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      mobile: row.mobile,
      address: row.address || '',
      role: row.role,
    };

    const token = signToken({ sub: user.id, role: 'customer' });
    setAuthCookie(res, CUSTOMER_COOKIE, token);
    return res.json({ user });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const newPassword = String(req.body?.newPassword || '');

    if (!isValidEmail(email)) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid email address.' });
    }
    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ error: 'New password must be at least 6 characters.' });
    }

    const row = db
      .prepare(
        `SELECT id FROM users WHERE LOWER(email) = ? AND role = 'customer'`
      )
      .get(email);
    if (!row) {
      return res
        .status(404)
        .json({ error: 'No customer account found for this email address.' });
    }

    db.prepare(
      `UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`
    ).run(hashPassword(newPassword), new Date().toISOString(), row.id);

    return res.json({ ok: true, email });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req, CUSTOMER_COOKIE);
    if (!user || user.role !== 'customer') {
      return res.json({ user: null });
    }
    return res.json({ user });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearAuthCookie(res, CUSTOMER_COOKIE);
    res.json({ ok: true });
  });

  /* =========================================================
     PUBLIC BOOKING CREATION & TRACKING
  ========================================================= */
  app.post('/api/bookings', (req, res) => {
    const customer = getAuthenticatedUser(req, CUSTOMER_COOKIE);

    const customerName = String(req.body?.customerName || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const email = String(req.body?.email || customer?.email || '')
      .trim()
      .toLowerCase();
    const customerAddress = String(
      req.body?.customerAddress || customer?.address || ''
    ).trim();
    const vehicleNumber = normalizeVehicleNumber(req.body?.vehicleNumber || '');
    const bikeBrand = String(req.body?.bikeBrand || '').trim();
    const bikeType = String(
      req.body?.bikeType || 'Commuter Bike (100–160cc)'
    ).trim();
    const bikeModel = String(req.body?.bikeModel || '').trim();
    const manufacturingYear = String(req.body?.manufacturingYear || '').trim();
    const kilometresDriven = String(req.body?.kilometresDriven || '').trim();
    const serviceId = String(req.body?.serviceId || '').trim();
    const additionalProblems = String(req.body?.additionalProblems || '').trim();
    const bookingDate = String(req.body?.bookingDate || '').trim();
    const preferredTime = String(
      req.body?.preferredTime || '9:00 AM – 11:00 AM'
    ).trim();
    const notes = String(req.body?.notes || '').trim();

    if (customerName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!isValidIndianMobile(phone)) {
      return res
        .status(400)
        .json({ error: 'Enter a valid 10-digit Indian mobile number.' });
    }
    if (email && !isValidEmail(email)) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid email address.' });
    }
    if (
      vehicleNumber &&
      (vehicleNumber.length < 6 || vehicleNumber.length > 12)
    ) {
      return res.status(400).json({
        error: 'Enter a valid bike registration number (e.g. TN-69-AB-1234).',
      });
    }
    if (bikeModel.length < 1 && !bikeType) {
      return res
        .status(400)
        .json({ error: 'Please enter your bike or scooter model.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)) {
      return res
        .status(400)
        .json({ error: 'Please select a valid preferred service date.' });
    }

    const serviceRow =
      db.prepare('SELECT * FROM services WHERE id = ?').get(serviceId) ||
      db
        .prepare(
          'SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC LIMIT 1'
        )
        .get();

    if (!serviceRow) {
      return res.status(400).json({ error: 'Selected service not found.' });
    }

    const { category, minPrice, maxPrice } = buildEstimateForService(
      serviceRow,
      bikeType,
      req.body?.bikeCategory
    );

    const estimatedMin =
      Number.isFinite(Number(req.body?.estimatedMinPrice)) &&
      Number(req.body?.estimatedMinPrice) > 0
        ? Math.round(Number(req.body.estimatedMinPrice))
        : minPrice;
    const estimatedMax =
      Number.isFinite(Number(req.body?.estimatedMaxPrice)) &&
      Number(req.body?.estimatedMaxPrice) >= estimatedMin
        ? Math.round(Number(req.body.estimatedMaxPrice))
        : maxPrice;

    let resolvedCustomerId = customer?.id ?? null;
    if (!resolvedCustomerId && email) {
      const matched = db
        .prepare(
          `SELECT id FROM users WHERE LOWER(email) = ? AND role = 'customer'`
        )
        .get(email);
      if (matched) resolvedCustomerId = matched.id;
    }

    const bookingCode = generateUniqueBookingCode();
    const now = new Date().toISOString();
    const resolvedModel = bikeModel || bikeType;
    const mechanicNote = notes
      ? `Booked online for ${bookingDate} (${preferredTime}). Rider note: ${notes}`
      : `Booked online for ${bookingDate} (${preferredTime}). Our bike service advisor will confirm your bay slot shortly.`;

    const info = db
      .prepare(
        `INSERT INTO bookings (
          booking_code, customer_id, customer_name, phone, email, customer_address,
          vehicle_number, bike_brand, bike_type, bike_category, bike_model,
          manufacturing_year, kilometres_driven,
          service_id, service_title, additional_problems,
          estimated_min_price, estimated_max_price, final_price,
          booking_date, preferred_time, notes, internal_notes,
          assigned_mechanic_id, assigned_mechanic_name,
          status, payment_status, bay, mechanic_note,
          completed_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', NULL, '', 'Pending', 'Unpaid', 'Reception Queue', ?, NULL, ?, ?)`
      )
      .run(
        bookingCode,
        resolvedCustomerId,
        customerName,
        phone,
        email,
        customerAddress,
        vehicleNumber,
        bikeBrand,
        bikeType,
        category,
        resolvedModel,
        manufacturingYear,
        kilometresDriven,
        serviceRow.id,
        serviceRow.title,
        additionalProblems,
        estimatedMin,
        estimatedMax,
        estimatedMin,
        bookingDate,
        preferredTime,
        notes,
        mechanicNote,
        now,
        now
      );

    const created = db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(Number(info.lastInsertRowid));
    return res.status(201).json({ booking: mapBookingRow(created) });
  });

  app.get('/api/bookings/track', (req, res) => {
    const rawQuery = String(req.query?.q || '').trim();
    if (!rawQuery) {
      return res.json({ booking: null });
    }

    const normalizedUpper = normalizeVehicleNumber(rawQuery);
    const codeFormatted = rawQuery.toUpperCase().replace(/\s+/g, '');
    const phoneDigits = normalizePhoneDigits(rawQuery);

    const allRows = db
      .prepare('SELECT * FROM bookings ORDER BY id DESC')
      .all();

    const matched = allRows.find((row) => {
      const rowCode = String(row.booking_code || '').toUpperCase();
      const rowCodeCompact = rowCode.replace(/[^A-Z0-9]/g, '');
      const rowPlate = normalizeVehicleNumber(row.vehicle_number);
      const rowPhone = normalizePhoneDigits(row.phone);

      if (rowCode === codeFormatted || rowCodeCompact === normalizedUpper) {
        return true;
      }
      if (
        rowPlate &&
        normalizedUpper.length >= 4 &&
        rowPlate === normalizedUpper
      ) {
        return true;
      }
      if (phoneDigits.length === 10 && rowPhone === phoneDigits) {
        return true;
      }
      return false;
    });

    if (!matched) {
      return res.json({ booking: null });
    }

    return res.json({
      booking: {
        id: matched.id,
        bookingCode: matched.booking_code,
        vehicleNumber: matched.vehicle_number,
        bikeBrand: matched.bike_brand || '',
        bikeType: matched.bike_type,
        bikeCategory: matched.bike_category,
        bikeModel: matched.bike_model,
        serviceTitle: matched.service_title,
        assignedMechanicName: matched.assigned_mechanic_name || '',
        status: matched.status,
        bay: matched.bay,
        mechanicNote: matched.mechanic_note,
        bookingDate: matched.booking_date,
        preferredTime: matched.preferred_time,
        estimatedMinPrice: matched.estimated_min_price,
        estimatedMaxPrice: matched.estimated_max_price,
        finalPrice: matched.final_price,
        paymentStatus: matched.payment_status,
        updatedAt: matched.updated_at,
      },
    });
  });

  app.get('/api/bookings/my', (req, res) => {
    const customer = getAuthenticatedUser(req, CUSTOMER_COOKIE);
    if (!customer || customer.role !== 'customer') {
      return res.status(401).json({ error: 'Sign in required.' });
    }
    const digits = normalizePhoneDigits(customer.mobile);
    const rows = db
      .prepare(
        `SELECT * FROM bookings
         WHERE customer_id = ? OR LOWER(email) = ?
         ORDER BY id DESC`
      )
      .all(customer.id, customer.email.toLowerCase());

    const extraByPhone = digits
      ? db
          .prepare('SELECT * FROM bookings ORDER BY id DESC')
          .all()
          .filter(
            (r) =>
              normalizePhoneDigits(r.phone) === digits &&
              !rows.some((existing) => existing.id === r.id)
          )
      : [];

    const combined = [...rows, ...extraByPhone].map(mapBookingRow);
    return res.json({ bookings: combined });
  });

  app.post('/api/enquiries', (req, res) => {
    const fullName = String(req.body?.fullName || '').trim();
    const mobileNumber = String(req.body?.mobileNumber || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const bikeBrand = String(req.body?.bikeBrand || '').trim();
    const bikeModel = String(req.body?.bikeModel || '').trim();
    const enquiryType = String(
      req.body?.enquiryType || 'General Service'
    ).trim();
    const subject = String(req.body?.subject || '').trim();
    const message = String(req.body?.message || '').trim();

    if (
      fullName.length < 2 ||
      !isValidIndianMobile(mobileNumber) ||
      !isValidEmail(email)
    ) {
      return res
        .status(400)
        .json({ error: 'Valid name, mobile, and email are required.' });
    }
    if (message.length < 5) {
      return res
        .status(400)
        .json({ error: 'Please include an enquiry message.' });
    }

    const referenceId = `ENQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO enquiries (
        reference_id, full_name, mobile_number, email,
        bike_brand, bike_model, enquiry_type, subject, message, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', ?)`
    ).run(
      referenceId,
      fullName,
      mobileNumber,
      email,
      bikeBrand,
      bikeModel,
      enquiryType,
      subject,
      message,
      now
    );

    return res.status(201).json({ referenceId, createdAt: now });
  });

  /* =========================================================
     ADMIN AUTHENTICATION & PROFILE
  ========================================================= */
  app.post('/api/admin/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      return res
        .status(400)
        .json({ error: 'Admin email and password are required.' });
    }

    if (email !== AUTHORIZED_ADMIN_EMAIL) {
      return res.status(403).json({
        error:
          'Access denied. This email is not authorized for Pearl City Bike Care admin access.',
      });
    }

    const row = db
      .prepare(
        `SELECT id, full_name, email, mobile, address, profile_photo, password_hash, role FROM users WHERE LOWER(email) = ? AND role = 'admin'`
      )
      .get(AUTHORIZED_ADMIN_EMAIL);

    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({
        error: 'Incorrect password for the authorized admin account.',
      });
    }

    const admin = {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      mobile: row.mobile,
      address: row.address || '',
      profilePhoto: row.profile_photo || '',
      role: row.role,
    };

    const token = signToken({
      sub: admin.id,
      role: 'admin',
      email: admin.email.toLowerCase(),
    });
    setAuthCookie(res, ADMIN_COOKIE, token);
    logAdminActivity({
      adminEmail: admin.email,
      adminName: admin.fullName,
      action: 'Admin Login',
      entityType: 'auth',
      details: 'Signed in to Workshop Management System',
    });
    return res.json({ admin });
  });

  app.post('/api/admin/logout', (req, res) => {
    const admin = getAuthenticatedUser(req, ADMIN_COOKIE);
    if (admin) {
      logAdminActivity({
        adminEmail: admin.email,
        adminName: admin.fullName,
        action: 'Admin Logout',
        entityType: 'auth',
        details: 'Signed out of admin session',
      });
    }
    clearAuthCookie(res, ADMIN_COOKIE);
    res.json({ ok: true });
  });

  app.get('/api/admin/me', (req, res) => {
    const admin = getAuthenticatedUser(req, ADMIN_COOKIE);
    if (!isAuthorizedAdminUser(admin)) {
      return res
        .status(401)
        .json({ error: 'Not authenticated as authorized admin.' });
    }
    return res.json({ admin });
  });

  app.get('/api/admin/profile', requireAdmin, (req, res) => {
    return res.json({ admin: req.admin });
  });

  app.put('/api/admin/profile', requireAdmin, (req, res) => {
    const fullName = String(req.body?.fullName ?? req.admin.fullName).trim();
    const mobile = String(req.body?.mobile ?? req.admin.mobile).trim();
    const address = String(req.body?.address ?? req.admin.address).trim();
    const profilePhoto = String(
      req.body?.profilePhoto ?? req.admin.profilePhoto
    ).trim();

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Admin name must be at least 2 characters.' });
    }

    db.prepare(
      `UPDATE users SET full_name = ?, mobile = ?, address = ?, profile_photo = ?, updated_at = ? WHERE id = ?`
    ).run(
      fullName,
      mobile,
      address,
      profilePhoto,
      new Date().toISOString(),
      req.admin.id
    );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: fullName,
      action: 'Updated Admin Profile',
      entityType: 'profile',
      entityId: req.admin.id,
      details: `Updated profile details for ${req.admin.email}`,
    });

    const updated = getAuthenticatedUser(req, ADMIN_COOKIE);
    return res.json({ admin: updated });
  });

  app.put('/api/admin/profile/password', requireAdmin, (req, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!currentPassword || newPassword.length < 6) {
      return res.status(400).json({
        error: 'Current password and a new password (min 6 characters) are required.',
      });
    }

    const row = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(req.admin.id);
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
      return res
        .status(401)
        .json({ error: 'Current admin password is incorrect.' });
    }

    db.prepare(
      `UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`
    ).run(hashPassword(newPassword), new Date().toISOString(), req.admin.id);

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Changed Admin Password',
      entityType: 'security',
      entityId: req.admin.id,
      details: 'Administrator password rotated successfully',
    });

    return res.json({ ok: true });
  });

  /* =========================================================
     1. ADVANCED DASHBOARD OVERVIEW
  ========================================================= */
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const {
      payments,
      bookings,
      expenses,
      totalRevenue,
      pendingPayments,
      monthlyExpenses,
      totalExpenses,
      netProfit,
    } = computeConfirmedRevenueStats();

    const customerRows = db
      .prepare(
        `SELECT id, full_name, email, mobile, address, profile_photo, created_at
         FROM users WHERE role = 'customer' ORDER BY id DESC`
      )
      .all();
    const mechanics = db
      .prepare('SELECT * FROM mechanics')
      .all()
      .map(mapMechanicRow);
    const lowStockParts = db
      .prepare('SELECT * FROM inventory_parts WHERE quantity <= min_stock')
      .all()
      .map(mapInventoryPartRow);

    const todayStr = new Date().toISOString().slice(0, 10);

    const totalBookings = bookings.length;
    const todaysBookings = bookings.filter(
      (b) => b.bookingDate === todayStr
    ).length;
    const pendingBookings = bookings.filter((b) => b.status === 'Pending').length;
    const approvedBookings = bookings.filter(
      (b) => b.status === 'Approved'
    ).length;
    const inProgressServices = bookings.filter(
      (b) => b.status === 'In Progress' || b.status === 'Waiting for Spare Parts'
    ).length;
    const completedServices = bookings.filter(
      (b) => b.status === 'Completed'
    ).length;
    const cancelledBookings = bookings.filter(
      (b) => b.status === 'Cancelled' || b.status === 'Rejected'
    ).length;

    // Monthly revenue + expense chart (last 6 months)
    const monthBuckets = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', {
        month: 'short',
        year: '2-digit',
      });
      monthBuckets.push({
        month: ym,
        label,
        revenue: 0,
        expenses: 0,
        netProfit: 0,
        bookings: 0,
        completed: 0,
      });
    }

    for (const b of bookings) {
      const ym = String(b.bookingDate || b.createdAt).slice(0, 7);
      const bucket = monthBuckets.find((m) => m.month === ym);
      if (bucket) {
        bucket.bookings += 1;
        if (b.status === 'Completed') bucket.completed += 1;
      }
    }
    for (const p of payments) {
      if (Number(p.amountPaid) <= 0) continue;
      const ym = String(p.paymentDate || p.updatedAt).slice(0, 7);
      const bucket = monthBuckets.find((m) => m.month === ym);
      if (bucket) bucket.revenue += Number(p.amountPaid) || 0;
    }
    for (const e of expenses) {
      const ym = String(e.expenseDate || e.createdAt).slice(0, 7);
      const bucket = monthBuckets.find((m) => m.month === ym);
      if (bucket) bucket.expenses += Number(e.amount) || 0;
    }
    for (const bucket of monthBuckets) {
      bucket.netProfit = bucket.revenue - bucket.expenses;
    }

    // Weekly booking chart (last 7 days)
    const weeklyBookings = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now.getTime() - i * 86400000);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('en-IN', {
        weekday: 'short',
      });
      const count = bookings.filter((b) => b.bookingDate === dateStr).length;
      weeklyBookings.push({ date: dateStr, label: dayLabel, count });
    }

    // Service popularity chart
    const serviceMap = new Map();
    for (const b of bookings) {
      const cur = serviceMap.get(b.serviceTitle) || {
        serviceTitle: b.serviceTitle,
        count: 0,
        revenue: 0,
      };
      cur.count += 1;
      serviceMap.set(b.serviceTitle, cur);
    }
    for (const p of payments) {
      const matchedBooking = bookings.find((b) => b.id === p.bookingId);
      if (matchedBooking) {
        const cur = serviceMap.get(matchedBooking.serviceTitle);
        if (cur) cur.revenue += Number(p.amountPaid) || 0;
      }
    }
    const servicePopularity = Array.from(serviceMap.values()).sort(
      (a, b) => b.count - a.count
    );

    const statusList = [
      'Pending',
      'Approved',
      'In Progress',
      'Waiting for Spare Parts',
      'Completed',
      'Cancelled',
    ];
    const bookingsByStatus = statusList.map((status) => ({
      status,
      count: bookings.filter((b) =>
        status === 'Cancelled'
          ? b.status === 'Cancelled' || b.status === 'Rejected'
          : b.status === status
      ).length,
    }));

    const todaysSchedule = bookings
      .filter(
        (b) =>
          b.bookingDate === todayStr &&
          b.status !== 'Cancelled' &&
          b.status !== 'Rejected'
      )
      .sort((a, b) => a.preferredTime.localeCompare(b.preferredTime));

    const latestCustomers = customerRows.slice(0, 5).map((c) => ({
      id: c.id,
      fullName: c.full_name,
      email: c.email,
      mobile: c.mobile,
      createdAt: c.created_at,
    }));

    res.json({
      stats: {
        totalBookings,
        todaysBookings,
        pendingBookings,
        approvedBookings,
        inProgressServices,
        completedServices,
        cancelledBookings,
        totalCustomers: customerRows.length,
        totalMechanics: mechanics.length,
        activeMechanics: mechanics.filter((m) => m.isActive).length,
        totalRevenue,
        pendingPayments,
        monthlyExpenses,
        totalExpenses,
        netProfit,
        lowStockCount: lowStockParts.length,
      },
      monthlyRevenue: monthBuckets,
      weeklyBookings,
      servicePopularity,
      bookingsByStatus,
      recentBookings: bookings.slice(0, 6),
      todaysSchedule,
      latestCustomers,
    });
  });

  /* =========================================================
     2. ADVANCED BOOKING MANAGEMENT
  ========================================================= */
  app.get('/api/admin/bookings', requireAdmin, (req, res) => {
    const search = String(req.query?.search || '').trim().toLowerCase();
    const statusFilter = String(req.query?.status || '').trim();
    const mechanicFilter = String(req.query?.mechanicId || '').trim();

    let bookings = db
      .prepare('SELECT * FROM bookings ORDER BY id DESC')
      .all()
      .map(mapBookingRow);

    if (statusFilter && statusFilter !== 'All') {
      bookings = bookings.filter((b) =>
        statusFilter === 'Cancelled'
          ? b.status === 'Cancelled' || b.status === 'Rejected'
          : b.status === statusFilter
      );
    }
    if (mechanicFilter) {
      bookings = bookings.filter(
        (b) => String(b.assignedMechanicId || '') === mechanicFilter
      );
    }
    if (search) {
      bookings = bookings.filter(
        (b) =>
          b.bookingCode.toLowerCase().includes(search) ||
          b.customerName.toLowerCase().includes(search) ||
          b.phone.toLowerCase().includes(search) ||
          b.email.toLowerCase().includes(search) ||
          b.bikeBrand.toLowerCase().includes(search) ||
          b.bikeModel.toLowerCase().includes(search) ||
          b.bikeType.toLowerCase().includes(search) ||
          b.serviceTitle.toLowerCase().includes(search) ||
          b.vehicleNumber.toLowerCase().includes(search) ||
          b.assignedMechanicName.toLowerCase().includes(search)
      );
    }

    res.json({ bookings });
  });

  app.get('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }
    const row = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!row) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    const partsUsed = db
      .prepare(
        `SELECT u.*, p.part_code, p.name AS part_name, p.brand
         FROM inventory_usage u
         JOIN inventory_parts p ON p.id = u.part_id
         WHERE u.booking_id = ?
         ORDER BY u.id DESC`
      )
      .all(id);
    const payment = db
      .prepare('SELECT * FROM payments WHERE booking_id = ?')
      .get(id);
    return res.json({
      booking: mapBookingRow(row),
      partsUsed,
      payment: payment ? mapPaymentRow(payment) : null,
    });
  });

  app.patch('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }

    const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const nextStatus = req.body?.status ?? existing.status;
    if (!VALID_BOOKING_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid booking status.' });
    }

    // Do NOT auto-mark a booking as Paid without a confirmed payment record!
    // If an admin explicitly records/confirms a payment, use /api/admin/payments;
    // keep existing payment_status synchronized from payments table when available.
    const existingPayment = db
      .prepare('SELECT payment_status FROM payments WHERE booking_id = ?')
      .get(id);
    const nextPaymentStatus = existingPayment
      ? existingPayment.payment_status
      : existing.payment_status;

    const nextCustomerName = String(
      req.body?.customerName ?? existing.customer_name
    ).trim();
    const nextPhone = String(req.body?.phone ?? existing.phone).trim();
    const nextEmail = String(req.body?.email ?? existing.email)
      .trim()
      .toLowerCase();
    const nextAddress = String(
      req.body?.customerAddress ?? existing.customer_address
    ).trim();
    const nextVehicleNumber =
      req.body?.vehicleNumber !== undefined
        ? normalizeVehicleNumber(req.body.vehicleNumber)
        : existing.vehicle_number;
    const nextBikeBrand = String(
      req.body?.bikeBrand ?? existing.bike_brand
    ).trim();
    const nextBikeType = String(req.body?.bikeType ?? existing.bike_type).trim();
    const nextBikeModel = String(
      req.body?.bikeModel ?? existing.bike_model
    ).trim();
    const nextYear = String(
      req.body?.manufacturingYear ?? existing.manufacturing_year
    ).trim();
    const nextKm = String(
      req.body?.kilometresDriven ?? existing.kilometres_driven
    ).trim();
    const nextAdditionalProblems = String(
      req.body?.additionalProblems ?? existing.additional_problems
    ).trim();
    const nextBookingDate = String(
      req.body?.bookingDate ?? existing.booking_date
    ).trim();
    const nextPreferredTime = String(
      req.body?.preferredTime ?? existing.preferred_time
    ).trim();
    const nextNotes = String(req.body?.notes ?? existing.notes).trim();
    const nextInternalNotes = String(
      req.body?.internalNotes ?? existing.internal_notes
    ).trim();

    let nextFinalPrice = existing.final_price;
    if (req.body?.finalPrice !== undefined) {
      const parsed = Number(req.body.finalPrice);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return res
          .status(400)
          .json({ error: 'Final price must be a valid non-negative number.' });
      }
      nextFinalPrice = Math.round(parsed);
    }

    // Mechanic assignment + conflict check warning
    let nextMechanicId = existing.assigned_mechanic_id;
    let nextMechanicName = existing.assigned_mechanic_name || '';
    if (req.body?.assignedMechanicId !== undefined) {
      if (
        req.body.assignedMechanicId === null ||
        req.body.assignedMechanicId === ''
      ) {
        nextMechanicId = null;
        nextMechanicName = '';
      } else {
        const mechId = Number(req.body.assignedMechanicId);
        const mech = db
          .prepare('SELECT id, name, is_active FROM mechanics WHERE id = ?')
          .get(mechId);
        if (!mech) {
          return res.status(400).json({ error: 'Selected mechanic not found.' });
        }
        nextMechanicId = mech.id;
        nextMechanicName = mech.name;
      }
    }

    let nextBay =
      req.body?.bay !== undefined ? String(req.body.bay).trim() : existing.bay;
    let nextMechanicNote =
      req.body?.mechanicNote !== undefined
        ? String(req.body.mechanicNote).trim()
        : existing.mechanic_note;

    if (req.body?.status && req.body?.status !== existing.status) {
      if (req.body?.bay === undefined) {
        if (nextStatus === 'Approved') nextBay = 'Bay 1 — Scheduled';
        else if (nextStatus === 'In Progress')
          nextBay = 'Bay 2 — Service Active';
        else if (nextStatus === 'Waiting for Spare Parts')
          nextBay = 'Bay 3 — Parts Hold';
        else if (nextStatus === 'Completed') nextBay = 'Delivery Counter';
        else if (nextStatus === 'Cancelled' || nextStatus === 'Rejected')
          nextBay = 'Cancelled / Closed';
      }
      if (req.body?.mechanicNote === undefined) {
        if (nextStatus === 'Approved') {
          nextMechanicNote =
            'Booking approved by workshop admin. Your service bay slot is confirmed.';
        } else if (nextStatus === 'In Progress') {
          nextMechanicNote =
            'Mechanic has started work on your bike in the service bay.';
        } else if (nextStatus === 'Waiting for Spare Parts') {
          nextMechanicNote =
            'Bike inspected. Waiting for genuine OEM spare parts arrival.';
        } else if (nextStatus === 'Completed') {
          nextMechanicNote =
            'All requested services completed and road-tested. Ready for pickup.';
        } else if (nextStatus === 'Cancelled' || nextStatus === 'Rejected') {
          nextMechanicNote =
            'Booking cancelled. Contact Pearl City Bike Care if you want to reschedule.';
        }
      }
    }

    const now = new Date().toISOString();
    const completedAt =
      nextStatus === 'Completed' ? existing.completed_at || now : null;

    db.prepare(
      `UPDATE bookings SET
        customer_name = ?,
        phone = ?,
        email = ?,
        customer_address = ?,
        vehicle_number = ?,
        bike_brand = ?,
        bike_type = ?,
        bike_model = ?,
        manufacturing_year = ?,
        kilometres_driven = ?,
        additional_problems = ?,
        booking_date = ?,
        preferred_time = ?,
        notes = ?,
        internal_notes = ?,
        assigned_mechanic_id = ?,
        assigned_mechanic_name = ?,
        status = ?,
        payment_status = ?,
        final_price = ?,
        bay = ?,
        mechanic_note = ?,
        completed_at = ?,
        updated_at = ?
       WHERE id = ?`
    ).run(
      nextCustomerName,
      nextPhone,
      nextEmail,
      nextAddress,
      nextVehicleNumber,
      nextBikeBrand,
      nextBikeType,
      nextBikeModel,
      nextYear,
      nextKm,
      nextAdditionalProblems,
      nextBookingDate,
      nextPreferredTime,
      nextNotes,
      nextInternalNotes,
      nextMechanicId,
      nextMechanicName,
      nextStatus,
      nextPaymentStatus,
      nextFinalPrice,
      nextBay,
      nextMechanicNote,
      completedAt,
      now,
      id
    );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: `Booking ${nextStatus}`,
      entityType: 'booking',
      entityId: existing.booking_code,
      details: `${existing.booking_code} (${nextCustomerName}) updated — Status: ${nextStatus}${
        nextMechanicName ? `, Mechanic: ${nextMechanicName}` : ''
      }`,
    });

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    return res.json({ booking: mapBookingRow(updated) });
  });

  app.post('/api/admin/bookings/:id/parts', requireAdmin, (req, res) => {
    const bookingId = Number(req.params.id);
    const partId = Number(req.body?.partId);
    const qty = Number(req.body?.quantity);
    const note = String(req.body?.note || '').trim();

    if (
      !Number.isInteger(bookingId) ||
      !Number.isInteger(partId) ||
      !Number.isInteger(qty) ||
      qty <= 0
    ) {
      return res
        .status(400)
        .json({ error: 'Valid booking, part, and positive quantity are required.' });
    }

    const booking = db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(bookingId);
    const part = db
      .prepare('SELECT * FROM inventory_parts WHERE id = ?')
      .get(partId);

    if (!booking || !part) {
      return res.status(404).json({ error: 'Booking or spare part not found.' });
    }
    if (part.quantity < qty) {
      return res.status(400).json({
        error: `Insufficient stock for ${part.name}. Available: ${part.quantity}.`,
      });
    }

    const now = new Date().toISOString();
    const nextQty = part.quantity - qty;
    db.prepare(
      `UPDATE inventory_parts SET quantity = ?, last_updated = ? WHERE id = ?`
    ).run(nextQty, now.slice(0, 10), partId);

    db.prepare(
      `INSERT INTO inventory_usage (part_id, booking_id, quantity_used, unit_price, note, used_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(partId, bookingId, qty, part.selling_price, note || `Used on ${booking.booking_code}`, now);

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Issued Spare Part',
      entityType: 'inventory',
      entityId: part.part_code,
      details: `Issued ${qty} x ${part.name} for booking ${booking.booking_code}`,
    });

    return res.status(201).json({ ok: true, remainingStock: nextQty });
  });

  app.delete('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid booking ID.' });
    }
    const existing = db
      .prepare('SELECT id, booking_code, customer_name FROM bookings WHERE id = ?')
      .get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    db.prepare('DELETE FROM bookings WHERE id = ?').run(id);

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Deleted Booking',
      entityType: 'booking',
      entityId: existing.booking_code,
      details: `Removed booking ${existing.booking_code} (${existing.customer_name})`,
    });

    return res.json({ ok: true, id });
  });

  /* =========================================================
     3. MECHANIC MANAGEMENT
  ========================================================= */
  app.get('/api/admin/mechanics', requireAdmin, (_req, res) => {
    const mechanics = db
      .prepare('SELECT * FROM mechanics ORDER BY is_active DESC, id ASC')
      .all()
      .map(mapMechanicRow);
    const bookings = db.prepare('SELECT * FROM bookings').all().map(mapBookingRow);

    const enriched = mechanics.map((m) => {
      const assigned = bookings.filter((b) => b.assignedMechanicId === m.id);
      const completed = assigned.filter((b) => b.status === 'Completed');
      const activeJobs = assigned.filter(
        (b) =>
          b.status === 'Approved' ||
          b.status === 'In Progress' ||
          b.status === 'Waiting for Spare Parts'
      );
      return {
        ...m,
        assignedCount: assigned.length,
        activeCount: activeJobs.length,
        completedCount: completed.length,
      };
    });

    res.json({ mechanics: enriched });
  });

  app.get('/api/admin/mechanics/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT * FROM mechanics WHERE id = ?').get(id);
    if (!row) {
      return res.status(404).json({ error: 'Mechanic not found.' });
    }
    const history = db
      .prepare('SELECT * FROM bookings WHERE assigned_mechanic_id = ? ORDER BY id DESC')
      .all(id)
      .map(mapBookingRow);

    return res.json({
      mechanic: mapMechanicRow(row),
      history,
    });
  });

  app.post('/api/admin/mechanics', requireAdmin, (req, res) => {
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const specialization = String(req.body?.specialization || '').trim();
    const experienceYears = Number(req.body?.experienceYears ?? 1);
    const availability = String(req.body?.availability || 'Available').trim();
    const profilePhoto = String(req.body?.profilePhoto || '').trim();

    if (name.length < 2 || !phone || specialization.length < 2) {
      return res.status(400).json({
        error: 'Mechanic name, phone number, and specialization are required.',
      });
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO mechanics (
          name, profile_photo, phone, email, specialization,
          experience_years, availability, is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      )
      .run(
        name,
        profilePhoto,
        phone,
        email,
        specialization,
        Math.max(0, Math.round(experienceYears)),
        availability,
        now,
        now
      );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Added Mechanic',
      entityType: 'mechanic',
      entityId: info.lastInsertRowid,
      details: `Added mechanic ${name} (${specialization})`,
    });

    const created = db
      .prepare('SELECT * FROM mechanics WHERE id = ?')
      .get(Number(info.lastInsertRowid));
    return res.status(201).json({ mechanic: mapMechanicRow(created) });
  });

  app.put('/api/admin/mechanics/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM mechanics WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Mechanic not found.' });
    }

    const name = String(req.body?.name ?? existing.name).trim();
    const phone = String(req.body?.phone ?? existing.phone).trim();
    const email = String(req.body?.email ?? existing.email)
      .trim()
      .toLowerCase();
    const specialization = String(
      req.body?.specialization ?? existing.specialization
    ).trim();
    const experienceYears = Number(
      req.body?.experienceYears ?? existing.experience_years
    );
    const availability = String(
      req.body?.availability ?? existing.availability
    ).trim();
    const profilePhoto = String(
      req.body?.profilePhoto ?? existing.profile_photo
    ).trim();
    const isActive =
      req.body?.isActive !== undefined
        ? req.body.isActive
          ? 1
          : 0
        : existing.is_active;

    if (name.length < 2 || !phone || specialization.length < 2) {
      return res.status(400).json({
        error: 'Mechanic name, phone, and specialization are required.',
      });
    }

    db.prepare(
      `UPDATE mechanics SET
        name = ?, profile_photo = ?, phone = ?, email = ?, specialization = ?,
        experience_years = ?, availability = ?, is_active = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      name,
      profilePhoto,
      phone,
      email,
      specialization,
      Math.max(0, Math.round(experienceYears)),
      isActive ? availability : 'Inactive',
      isActive,
      new Date().toISOString(),
      id
    );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: isActive ? 'Updated Mechanic' : 'Deactivated Mechanic',
      entityType: 'mechanic',
      entityId: id,
      details: `${name} (${isActive ? availability : 'Inactive'})`,
    });

    const updated = db.prepare('SELECT * FROM mechanics WHERE id = ?').get(id);
    return res.json({ mechanic: mapMechanicRow(updated) });
  });

  app.delete('/api/admin/mechanics/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM mechanics WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Mechanic not found.' });
    }
    db.prepare('DELETE FROM mechanics WHERE id = ?').run(id);

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Deleted Mechanic',
      entityType: 'mechanic',
      entityId: id,
      details: `Deleted mechanic account ${existing.name}`,
    });

    return res.json({ ok: true, id });
  });

  /* =========================================================
     4. SPARE PARTS & INVENTORY MANAGEMENT
  ========================================================= */
  app.get('/api/admin/inventory', requireAdmin, (req, res) => {
    const search = String(req.query?.search || '').trim().toLowerCase();
    const category = String(req.query?.category || '').trim();
    const lowStockOnly = req.query?.lowStockOnly === 'true';

    let parts = db
      .prepare('SELECT * FROM inventory_parts ORDER BY id DESC')
      .all()
      .map(mapInventoryPartRow);

    if (category && category !== 'All') {
      parts = parts.filter((p) => p.category === category);
    }
    if (lowStockOnly) {
      parts = parts.filter((p) => p.isLowStock);
    }
    if (search) {
      parts = parts.filter(
        (p) =>
          p.partCode.toLowerCase().includes(search) ||
          p.name.toLowerCase().includes(search) ||
          p.brand.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          p.supplierName.toLowerCase().includes(search)
      );
    }

    const usageLogs = db
      .prepare(
        `SELECT u.*, p.part_code, p.name AS part_name, b.booking_code
         FROM inventory_usage u
         JOIN inventory_parts p ON p.id = u.part_id
         LEFT JOIN bookings b ON b.id = u.booking_id
         ORDER BY u.id DESC
         LIMIT 50`
      )
      .all();

    res.json({
      parts,
      lowStockCount: db
        .prepare('SELECT COUNT(*) AS count FROM inventory_parts WHERE quantity <= min_stock')
        .get().count,
      usageLogs,
    });
  });

  app.post('/api/admin/inventory', requireAdmin, (req, res) => {
    const name = String(req.body?.name || '').trim();
    const partCode = String(
      req.body?.partCode || `SP-${Math.floor(200 + Math.random() * 799)}`
    )
      .trim()
      .toUpperCase();
    const category = String(req.body?.category || 'General Spares').trim();
    const brand = String(req.body?.brand || 'OEM').trim();
    const purchasePrice = Number(req.body?.purchasePrice || 0);
    const sellingPrice = Number(req.body?.sellingPrice || 0);
    const quantity = Number(req.body?.quantity || 0);
    const minStock = Number(req.body?.minStock || 5);
    const supplierName = String(req.body?.supplierName || '').trim();

    if (name.length < 2 || !partCode) {
      return res
        .status(400)
        .json({ error: 'Spare part name and Part ID are required.' });
    }
    if (
      !Number.isFinite(purchasePrice) ||
      purchasePrice < 0 ||
      !Number.isFinite(sellingPrice) ||
      sellingPrice < 0 ||
      !Number.isFinite(quantity) ||
      quantity < 0
    ) {
      return res
        .status(400)
        .json({ error: 'Prices and stock quantity must be non-negative.' });
    }

    if (
      db
        .prepare('SELECT id FROM inventory_parts WHERE part_code = ?')
        .get(partCode)
    ) {
      return res
        .status(409)
        .json({ error: `Part ID ${partCode} already exists.` });
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO inventory_parts (
          part_code, name, category, brand, purchase_price, selling_price,
          quantity, min_stock, supplier_name, last_updated, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        partCode,
        name,
        category,
        brand,
        Math.round(purchasePrice),
        Math.round(sellingPrice),
        Math.round(quantity),
        Math.max(0, Math.round(minStock)),
        supplierName,
        now.slice(0, 10),
        now
      );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Added Spare Part',
      entityType: 'inventory',
      entityId: partCode,
      details: `Added ${name} (${quantity} units in stock)`,
    });

    const created = db
      .prepare('SELECT * FROM inventory_parts WHERE id = ?')
      .get(Number(info.lastInsertRowid));
    return res.status(201).json({ part: mapInventoryPartRow(created) });
  });

  app.put('/api/admin/inventory/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const existing = db
      .prepare('SELECT * FROM inventory_parts WHERE id = ?')
      .get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Spare part not found.' });
    }

    const name = String(req.body?.name ?? existing.name).trim();
    const partCode = String(req.body?.partCode ?? existing.part_code)
      .trim()
      .toUpperCase();
    const category = String(req.body?.category ?? existing.category).trim();
    const brand = String(req.body?.brand ?? existing.brand).trim();
    const purchasePrice = Number(
      req.body?.purchasePrice ?? existing.purchase_price
    );
    const sellingPrice = Number(req.body?.sellingPrice ?? existing.selling_price);
    const quantity = Number(req.body?.quantity ?? existing.quantity);
    const minStock = Number(req.body?.minStock ?? existing.min_stock);
    const supplierName = String(
      req.body?.supplierName ?? existing.supplier_name
    ).trim();

    if (name.length < 2 || !partCode) {
      return res
        .status(400)
        .json({ error: 'Spare part name and Part ID are required.' });
    }

    db.prepare(
      `UPDATE inventory_parts SET
        part_code = ?, name = ?, category = ?, brand = ?,
        purchase_price = ?, selling_price = ?, quantity = ?, min_stock = ?,
        supplier_name = ?, last_updated = ?
       WHERE id = ?`
    ).run(
      partCode,
      name,
      category,
      brand,
      Math.max(0, Math.round(purchasePrice)),
      Math.max(0, Math.round(sellingPrice)),
      Math.max(0, Math.round(quantity)),
      Math.max(0, Math.round(minStock)),
      supplierName,
      new Date().toISOString().slice(0, 10),
      id
    );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Updated Spare Part',
      entityType: 'inventory',
      entityId: partCode,
      details: `${name} — Qty: ${Math.round(quantity)}`,
    });

    const updated = db
      .prepare('SELECT * FROM inventory_parts WHERE id = ?')
      .get(id);
    return res.json({ part: mapInventoryPartRow(updated) });
  });

  app.post('/api/admin/inventory/:id/usage', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const qty = Number(req.body?.quantityUsed || 0);
    const bookingId = req.body?.bookingId ? Number(req.body.bookingId) : null;
    const note = String(req.body?.note || '').trim();

    const part = db
      .prepare('SELECT * FROM inventory_parts WHERE id = ?')
      .get(id);
    if (!part) {
      return res.status(404).json({ error: 'Spare part not found.' });
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Quantity used must be positive.' });
    }
    if (part.quantity < qty) {
      return res
        .status(400)
        .json({ error: `Only ${part.quantity} unit(s) available in stock.` });
    }

    const now = new Date().toISOString();
    const nextQty = part.quantity - qty;
    db.prepare(
      `UPDATE inventory_parts SET quantity = ?, last_updated = ? WHERE id = ?`
    ).run(nextQty, now.slice(0, 10), id);

    db.prepare(
      `INSERT INTO inventory_usage (part_id, booking_id, quantity_used, unit_price, note, used_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      bookingId,
      qty,
      part.selling_price,
      note || 'Workshop stock consumption',
      now
    );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Logged Stock Usage',
      entityType: 'inventory',
      entityId: part.part_code,
      details: `Deducted ${qty} x ${part.name} (Remaining: ${nextQty})`,
    });

    const updated = db
      .prepare('SELECT * FROM inventory_parts WHERE id = ?')
      .get(id);
    return res.json({ part: mapInventoryPartRow(updated) });
  });

  app.delete('/api/admin/inventory/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const existing = db
      .prepare('SELECT * FROM inventory_parts WHERE id = ?')
      .get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Spare part not found.' });
    }
    db.prepare('DELETE FROM inventory_parts WHERE id = ?').run(id);

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Deleted Spare Part',
      entityType: 'inventory',
      entityId: existing.part_code,
      details: `Removed ${existing.name}`,
    });

    return res.json({ ok: true, id });
  });

  /* =========================================================
     5. CUSTOMER MANAGEMENT
  ========================================================= */
  app.get('/api/admin/customers', requireAdmin, (req, res) => {
    const search = String(req.query?.search || '').trim().toLowerCase();
    const customers = db
      .prepare(
        `SELECT id, full_name, email, mobile, address, profile_photo, notes, created_at
         FROM users WHERE role = 'customer' ORDER BY id DESC`
      )
      .all();
    const allBookings = db
      .prepare('SELECT * FROM bookings ORDER BY id DESC')
      .all()
      .map(mapBookingRow);
    const allPayments = db
      .prepare('SELECT * FROM payments ORDER BY id DESC')
      .all()
      .map(mapPaymentRow);

    let enriched = customers.map((c) => {
      const mobileDigits = normalizePhoneDigits(c.mobile);
      const customerBookings = allBookings.filter(
        (b) =>
          b.customerId === c.id ||
          (c.email && b.email.toLowerCase() === c.email.toLowerCase()) ||
          (mobileDigits && normalizePhoneDigits(b.phone) === mobileDigits)
      );
      const customerBookingIds = new Set(customerBookings.map((b) => b.id));
      const customerPayments = allPayments.filter(
        (p) => p.customerId === c.id || customerBookingIds.has(p.bookingId)
      );
      const completedCount = customerBookings.filter(
        (b) => b.status === 'Completed'
      ).length;
      const totalSpent = customerPayments.reduce(
        (sum, p) => sum + (Number(p.amountPaid) || 0),
        0
      );

      return {
        id: c.id,
        fullName: c.full_name,
        email: c.email,
        mobile: c.mobile,
        address: c.address || '',
        profilePhoto: c.profile_photo || '',
        notes: c.notes || '',
        createdAt: c.created_at,
        bookingCount: customerBookings.length,
        completedCount,
        totalSpent,
        lastBookingDate: customerBookings[0]?.bookingDate || null,
      };
    });

    if (search) {
      enriched = enriched.filter(
        (c) =>
          c.fullName.toLowerCase().includes(search) ||
          c.mobile.toLowerCase().includes(search) ||
          (normalizePhoneDigits(search) &&
            normalizePhoneDigits(c.mobile).includes(
              normalizePhoneDigits(search)
            )) ||
          c.email.toLowerCase().includes(search)
      );
    }

    res.json({ customers: enriched });
  });

  app.get('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid customer ID.' });
    }
    const customer = db
      .prepare(
        `SELECT id, full_name, email, mobile, address, profile_photo, notes, created_at FROM users WHERE id = ? AND role = 'customer'`
      )
      .get(id);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    const mobileDigits = normalizePhoneDigits(customer.mobile);
    const bookings = db
      .prepare('SELECT * FROM bookings ORDER BY id DESC')
      .all()
      .map(mapBookingRow)
      .filter(
        (b) =>
          b.customerId === customer.id ||
          (customer.email &&
            b.email.toLowerCase() === customer.email.toLowerCase()) ||
          (mobileDigits && normalizePhoneDigits(b.phone) === mobileDigits)
      );

    const bookingIds = new Set(bookings.map((b) => b.id));
    const payments = db
      .prepare('SELECT * FROM payments ORDER BY id DESC')
      .all()
      .map(mapPaymentRow)
      .filter((p) => p.customerId === customer.id || bookingIds.has(p.bookingId));

    // Unique vehicles owned/serviced by customer
    const vehicleMap = new Map();
    for (const b of bookings) {
      const key = b.vehicleNumber || `${b.bikeBrand}-${b.bikeModel}`;
      if (!vehicleMap.has(key)) {
        vehicleMap.set(key, {
          vehicleNumber: b.vehicleNumber || 'Not listed',
          bikeBrand: b.bikeBrand || '',
          bikeModel: b.bikeModel,
          bikeType: b.bikeType,
          manufacturingYear: b.manufacturingYear || '',
          kilometresDriven: b.kilometresDriven || '',
          lastServiced: b.bookingDate,
        });
      }
    }

    const totalSpent = payments.reduce(
      (sum, p) => sum + (Number(p.amountPaid) || 0),
      0
    );

    return res.json({
      customer: {
        id: customer.id,
        fullName: customer.full_name,
        email: customer.email,
        mobile: customer.mobile,
        address: customer.address || '',
        profilePhoto: customer.profile_photo || '',
        notes: customer.notes || '',
        createdAt: customer.created_at,
        bookingCount: bookings.length,
        completedCount: bookings.filter((b) => b.status === 'Completed').length,
        totalSpent,
        lastBookingDate: bookings[0]?.bookingDate || null,
      },
      bookings,
      vehicles: Array.from(vehicleMap.values()),
      payments,
    });
  });

  app.patch('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const customer = db
      .prepare(`SELECT * FROM users WHERE id = ? AND role = 'customer'`)
      .get(id);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    const address = String(req.body?.address ?? customer.address).trim();
    const notes = String(req.body?.notes ?? customer.notes).trim();
    const mobile = String(req.body?.mobile ?? customer.mobile).trim();

    db.prepare(
      `UPDATE users SET address = ?, notes = ?, mobile = ?, updated_at = ? WHERE id = ?`
    ).run(address, notes, mobile, new Date().toISOString(), id);

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Updated Customer Notes',
      entityType: 'customer',
      entityId: id,
      details: `Updated customer record for ${customer.full_name}`,
    });

    return res.json({ ok: true });
  });

  /* =========================================================
     6. PAYMENTS & BILLING + PDF INVOICE DATA
  ========================================================= */
  app.get('/api/admin/payments', requireAdmin, (req, res) => {
    const statusFilter = String(req.query?.status || '').trim();
    const search = String(req.query?.search || '').trim().toLowerCase();

    const payments = db
      .prepare('SELECT * FROM payments ORDER BY id DESC')
      .all()
      .map(mapPaymentRow);
    const bookings = db
      .prepare('SELECT * FROM bookings ORDER BY id DESC')
      .all()
      .map(mapBookingRow);
    const paymentBookingIds = new Set(payments.map((p) => p.bookingId));

    // Attach bookingCode + bike info to each payment
    const bookingById = new Map(bookings.map((b) => [b.id, b]));
    let enrichedPayments = payments.map((p) => {
      const b = bookingById.get(p.bookingId);
      return {
        ...p,
        bookingCode: b?.bookingCode || `#${p.bookingId}`,
        bikeModel: b?.bikeModel || '',
        vehicleNumber: b?.vehicleNumber || '',
        phone: b?.phone || '',
      };
    });

    if (statusFilter && statusFilter !== 'All') {
      enrichedPayments = enrichedPayments.filter(
        (p) => p.paymentStatus === statusFilter
      );
    }
    if (search) {
      enrichedPayments = enrichedPayments.filter(
        (p) =>
          p.invoiceNumber.toLowerCase().includes(search) ||
          p.bookingCode.toLowerCase().includes(search) ||
          p.customerName.toLowerCase().includes(search) ||
          p.serviceDescription.toLowerCase().includes(search)
      );
    }

    // Bookings that don't have an invoice/payment record yet
    const unbilledBookings = bookings.filter(
      (b) =>
        !paymentBookingIds.has(b.id) &&
        b.status !== 'Cancelled' &&
        b.status !== 'Rejected'
    );

    const totalCollected = payments.reduce(
      (sum, p) => sum + (Number(p.amountPaid) || 0),
      0
    );
    const totalPendingBalance = payments.reduce(
      (sum, p) => sum + Math.max(0, Number(p.remainingBalance) || 0),
      0
    );

    res.json({
      payments: enrichedPayments,
      unbilledBookings,
      summary: {
        totalCollected,
        totalPendingBalance,
        paidCount: payments.filter((p) => p.paymentStatus === 'Paid').length,
        partialCount: payments.filter(
          (p) => p.paymentStatus === 'Partially Paid'
        ).length,
        unpaidCount: payments.filter((p) => p.paymentStatus === 'Unpaid').length,
      },
    });
  });

  app.post('/api/admin/payments', requireAdmin, (req, res) => {
    const bookingId = Number(req.body?.bookingId);
    const serviceAmount = Math.max(0, Math.round(Number(req.body?.serviceAmount || 0)));
    const partsCharges = Math.max(0, Math.round(Number(req.body?.partsCharges || 0)));
    const labourCharges = Math.max(0, Math.round(Number(req.body?.labourCharges || 0)));
    const discount = Math.max(0, Math.round(Number(req.body?.discount || 0)));
    const amountPaid = Math.max(0, Math.round(Number(req.body?.amountPaid || 0)));
    const paymentMethod = VALID_PAYMENT_METHODS.includes(req.body?.paymentMethod)
      ? req.body.paymentMethod
      : 'Cash';
    const paymentDate = String(
      req.body?.paymentDate || new Date().toISOString().slice(0, 10)
    ).trim();
    const notes = String(req.body?.notes || '').trim();

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({ error: 'Valid booking ID is required.' });
    }

    const booking = db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const grossTotal =
      serviceAmount > 0 ? serviceAmount + partsCharges + labourCharges : partsCharges + labourCharges;
    const finalPayable = Math.max(0, grossTotal - discount);
    const clampedPaid = Math.min(finalPayable, amountPaid);
    const remainingBalance = Math.max(0, finalPayable - clampedPaid);

    let paymentStatus = 'Unpaid';
    if (finalPayable > 0 && clampedPaid >= finalPayable) {
      paymentStatus = 'Paid';
    } else if (clampedPaid > 0 && clampedPaid < finalPayable) {
      paymentStatus = 'Partially Paid';
    } else if (finalPayable === 0 && req.body?.paymentStatus === 'Paid') {
      paymentStatus = 'Paid';
    }

    const serviceDescription = String(
      req.body?.serviceDescription ||
        `${booking.service_title} — ${booking.bike_model}`
    ).trim();

    const now = new Date().toISOString();
    const existing = db
      .prepare('SELECT * FROM payments WHERE booking_id = ?')
      .get(bookingId);

    let paymentRow;
    if (existing) {
      db.prepare(
        `UPDATE payments SET
          service_description = ?, service_amount = ?, parts_charges = ?,
          labour_charges = ?, discount = ?, final_payable = ?,
          amount_paid = ?, remaining_balance = ?, payment_date = ?,
          payment_method = ?, payment_status = ?, notes = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        serviceDescription,
        serviceAmount,
        partsCharges,
        labourCharges,
        discount,
        finalPayable,
        clampedPaid,
        remainingBalance,
        clampedPaid > 0 ? paymentDate : '',
        paymentMethod,
        paymentStatus,
        notes,
        now,
        existing.id
      );
      paymentRow = db
        .prepare('SELECT * FROM payments WHERE id = ?')
        .get(existing.id);
    } else {
      const invoiceNumber = generateUniqueInvoiceNumber();
      const info = db
        .prepare(
          `INSERT INTO payments (
            invoice_number, booking_id, customer_id, customer_name,
            service_description, service_amount, parts_charges, labour_charges,
            discount, final_payable, amount_paid, remaining_balance,
            payment_date, payment_method, payment_status, notes,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          invoiceNumber,
          bookingId,
          booking.customer_id,
          booking.customer_name,
          serviceDescription,
          serviceAmount,
          partsCharges,
          labourCharges,
          discount,
          finalPayable,
          clampedPaid,
          remainingBalance,
          clampedPaid > 0 ? paymentDate : '',
          paymentMethod,
          paymentStatus,
          notes,
          now,
          now
        );
      paymentRow = db
        .prepare('SELECT * FROM payments WHERE id = ?')
        .get(Number(info.lastInsertRowid));
    }

    // Sync booking payment_status & final_price strictly from confirmed payment record
    db.prepare(
      `UPDATE bookings SET payment_status = ?, final_price = ?, updated_at = ? WHERE id = ?`
    ).run(paymentStatus, finalPayable, now, bookingId);

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: `Recorded Payment (${paymentStatus})`,
      entityType: 'payment',
      entityId: paymentRow.invoice_number,
      details: `${booking.booking_code} — Payable: ₹${finalPayable}, Paid: ₹${clampedPaid} (${paymentMethod})`,
    });

    return res.status(201).json({ payment: mapPaymentRow(paymentRow) });
  });

  app.get('/api/admin/payments/:bookingId/invoice', requireAdmin, (req, res) => {
    const bookingId = Number(req.params.bookingId);
    const booking = db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    const payment = db
      .prepare('SELECT * FROM payments WHERE booking_id = ?')
      .get(bookingId);
    const partsUsed = db
      .prepare(
        `SELECT u.*, p.part_code, p.name AS part_name, p.brand
         FROM inventory_usage u
         JOIN inventory_parts p ON p.id = u.part_id
         WHERE u.booking_id = ?
         ORDER BY u.id ASC`
      )
      .all(bookingId);

    return res.json({
      workshop: getWorkshopSettings(),
      booking: mapBookingRow(booking),
      payment: payment ? mapPaymentRow(payment) : null,
      partsUsed,
    });
  });

  /* =========================================================
     7. EXPENSE MANAGEMENT
  ========================================================= */
  app.get('/api/admin/expenses', requireAdmin, (req, res) => {
    const categoryFilter = String(req.query?.category || '').trim();
    const search = String(req.query?.search || '').trim().toLowerCase();

    const { totalRevenue, monthlyExpenses, totalExpenses, netProfit, expenses } =
      computeConfirmedRevenueStats();

    let filtered = [...expenses].sort((a, b) =>
      b.expenseDate.localeCompare(a.expenseDate)
    );
    if (categoryFilter && categoryFilter !== 'All') {
      filtered = filtered.filter((e) => e.category === categoryFilter);
    }
    if (search) {
      filtered = filtered.filter(
        (e) =>
          e.description.toLowerCase().includes(search) ||
          e.category.toLowerCase().includes(search) ||
          e.paymentMethod.toLowerCase().includes(search)
      );
    }

    res.json({
      expenses: filtered,
      summary: {
        totalRevenue,
        totalExpenses,
        monthlyExpenses,
        netProfit,
      },
    });
  });

  app.post('/api/admin/expenses', requireAdmin, (req, res) => {
    const category = String(req.body?.category || 'Other').trim();
    const description = String(req.body?.description || '').trim();
    const amount = Number(req.body?.amount || 0);
    const expenseDate = String(
      req.body?.expenseDate || new Date().toISOString().slice(0, 10)
    ).trim();
    const paymentMethod = String(req.body?.paymentMethod || 'UPI').trim();

    if (description.length < 2 || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        error: 'Valid expense description and positive amount are required.',
      });
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO expenses (category, description, amount, expense_date, payment_method, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        category,
        description,
        Math.round(amount),
        expenseDate,
        paymentMethod,
        now,
        now
      );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Recorded Expense',
      entityType: 'expense',
      entityId: info.lastInsertRowid,
      details: `${category}: ₹${Math.round(amount)} (${description})`,
    });

    const created = db
      .prepare('SELECT * FROM expenses WHERE id = ?')
      .get(Number(info.lastInsertRowid));
    return res.status(201).json({ expense: mapExpenseRow(created) });
  });

  app.put('/api/admin/expenses/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    const category = String(req.body?.category ?? existing.category).trim();
    const description = String(
      req.body?.description ?? existing.description
    ).trim();
    const amount = Number(req.body?.amount ?? existing.amount);
    const expenseDate = String(
      req.body?.expenseDate ?? existing.expense_date
    ).trim();
    const paymentMethod = String(
      req.body?.paymentMethod ?? existing.payment_method
    ).trim();

    if (description.length < 2 || !Number.isFinite(amount) || amount <= 0) {
      return res
        .status(400)
        .json({ error: 'Valid description and positive amount are required.' });
    }

    db.prepare(
      `UPDATE expenses SET category = ?, description = ?, amount = ?, expense_date = ?, payment_method = ?, updated_at = ? WHERE id = ?`
    ).run(
      category,
      description,
      Math.round(amount),
      expenseDate,
      paymentMethod,
      new Date().toISOString(),
      id
    );

    const updated = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    return res.json({ expense: mapExpenseRow(updated) });
  });

  app.delete('/api/admin/expenses/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Expense not found.' });
    }
    db.prepare('DELETE FROM expenses WHERE id = ?').run(id);

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Deleted Expense',
      entityType: 'expense',
      entityId: id,
      details: `Removed expense: ${existing.description} (₹${existing.amount})`,
    });

    return res.json({ ok: true, id });
  });

  /* =========================================================
     8. ADMIN SERVICES MANAGEMENT (Reflects live on customer site)
  ========================================================= */
  app.get('/api/admin/services', requireAdmin, (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM services ORDER BY sort_order ASC, title ASC')
      .all();
    res.json({ services: rows.map(mapServiceRow) });
  });

  app.post('/api/admin/services', requireAdmin, (req, res) => {
    const title = String(req.body?.title || '').trim();
    const category = String(
      req.body?.category || 'Periodic Maintenance'
    ).trim();
    const shortDescription = String(req.body?.shortDescription || '').trim();
    const duration = String(req.body?.duration || '1 – 2 hrs').trim();
    const startingPriceScooter = Number(req.body?.startingPriceScooter);
    const startingPriceMotorcycle = Number(req.body?.startingPriceMotorcycle);
    const categories = Array.isArray(req.body?.categories)
      ? req.body.categories.filter((c) => VALID_BIKE_CATEGORIES.includes(c))
      : ['scooter', 'motorcycle'];
    const includes = Array.isArray(req.body?.includes)
      ? req.body.includes.map((i) => String(i).trim()).filter(Boolean)
      : [];
    const requiredParts = Array.isArray(req.body?.requiredParts)
      ? req.body.requiredParts.map((i) => String(i).trim()).filter(Boolean)
      : [];
    const imageUrl = String(
      req.body?.imageUrl || '/src/assets/images/hero_bike_workshop.jpg'
    ).trim();
    const iconName = VALID_ICON_NAMES.includes(req.body?.iconName)
      ? req.body.iconName
      : 'wrench';
    const isActive = req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : 1;

    if (title.length < 2) {
      return res.status(400).json({ error: 'Service title is required.' });
    }
    if (shortDescription.length < 5) {
      return res.status(400).json({
        error: 'Service description must be at least 5 characters.',
      });
    }
    if (
      !Number.isFinite(startingPriceScooter) ||
      startingPriceScooter <= 0 ||
      !Number.isFinite(startingPriceMotorcycle) ||
      startingPriceMotorcycle <= 0
    ) {
      return res.status(400).json({
        error: 'Scooter and motorcycle prices must be positive numbers.',
      });
    }

    let id = slugifyServiceId(title);
    if (db.prepare('SELECT id FROM services WHERE id = ?').get(id)) {
      id = `${id}-${String(Date.now()).slice(-4)}`;
    }

    const maxOrderRow = db
      .prepare('SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM services')
      .get();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO services (
        id, title, category, short_description, categories_json,
        starting_price_scooter, starting_price_motorcycle,
        duration, includes_json, required_parts_json, image_url,
        icon_name, is_active, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      title,
      category,
      shortDescription,
      JSON.stringify(
        categories.length > 0 ? categories : ['scooter', 'motorcycle']
      ),
      Math.round(startingPriceScooter),
      Math.round(startingPriceMotorcycle),
      duration,
      JSON.stringify(
        includes.length > 0
          ? includes
          : ['Bike safety check', 'Genuine spare parts', 'Workshop quality test']
      ),
      JSON.stringify(requiredParts),
      imageUrl,
      iconName,
      isActive,
      (maxOrderRow.maxOrder || 0) + 1,
      now,
      now
    );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Added Service',
      entityType: 'service',
      entityId: id,
      details: `Added ${title} (Scooter ₹${Math.round(
        startingPriceScooter
      )}, Bike ₹${Math.round(startingPriceMotorcycle)})`,
    });

    const created = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
    return res.status(201).json({ service: mapServiceRow(created) });
  });

  app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '').trim();
    const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Service not found.' });
    }

    const title = String(req.body?.title ?? existing.title).trim();
    const category = String(req.body?.category ?? existing.category).trim();
    const shortDescription = String(
      req.body?.shortDescription ?? existing.short_description
    ).trim();
    const duration = String(req.body?.duration ?? existing.duration).trim();
    const startingPriceScooter = Number(
      req.body?.startingPriceScooter ?? existing.starting_price_scooter
    );
    const startingPriceMotorcycle = Number(
      req.body?.startingPriceMotorcycle ?? existing.starting_price_motorcycle
    );
    const categories = Array.isArray(req.body?.categories)
      ? req.body.categories.filter((c) => VALID_BIKE_CATEGORIES.includes(c))
      : JSON.parse(existing.categories_json);
    const includes = Array.isArray(req.body?.includes)
      ? req.body.includes.map((i) => String(i).trim()).filter(Boolean)
      : JSON.parse(existing.includes_json);
    const requiredParts = Array.isArray(req.body?.requiredParts)
      ? req.body.requiredParts.map((i) => String(i).trim()).filter(Boolean)
      : JSON.parse(existing.required_parts_json || '[]');
    const imageUrl = String(req.body?.imageUrl ?? existing.image_url).trim();
    const iconName = VALID_ICON_NAMES.includes(req.body?.iconName)
      ? req.body.iconName
      : existing.icon_name;
    const isActive =
      req.body?.isActive !== undefined
        ? req.body.isActive
          ? 1
          : 0
        : existing.is_active;

    if (title.length < 2 || shortDescription.length < 5) {
      return res
        .status(400)
        .json({ error: 'Valid service title and description are required.' });
    }
    if (
      !Number.isFinite(startingPriceScooter) ||
      startingPriceScooter <= 0 ||
      !Number.isFinite(startingPriceMotorcycle) ||
      startingPriceMotorcycle <= 0
    ) {
      return res
        .status(400)
        .json({ error: 'Prices must be positive numbers.' });
    }

    db.prepare(
      `UPDATE services SET
        title = ?,
        category = ?,
        short_description = ?,
        categories_json = ?,
        starting_price_scooter = ?,
        starting_price_motorcycle = ?,
        duration = ?,
        includes_json = ?,
        required_parts_json = ?,
        image_url = ?,
        icon_name = ?,
        is_active = ?,
        updated_at = ?
       WHERE id = ?`
    ).run(
      title,
      category,
      shortDescription,
      JSON.stringify(
        categories.length > 0 ? categories : ['scooter', 'motorcycle']
      ),
      Math.round(startingPriceScooter),
      Math.round(startingPriceMotorcycle),
      duration,
      JSON.stringify(includes),
      JSON.stringify(requiredParts),
      imageUrl,
      iconName,
      isActive,
      new Date().toISOString(),
      id
    );

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: isActive ? 'Updated Service' : 'Deactivated Service',
      entityType: 'service',
      entityId: id,
      details: `${title} (${isActive ? 'Active' : 'Inactive'})`,
    });

    const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
    return res.json({ service: mapServiceRow(updated) });
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '').trim();
    const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Service not found.' });
    }
    db.prepare('DELETE FROM services WHERE id = ?').run(id);

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Deleted Service',
      entityType: 'service',
      entityId: id,
      details: `Deleted service ${existing.title}`,
    });

    return res.json({ ok: true, id });
  });

  /* =========================================================
     9. WORKSHOP SCHEDULE (Daily & Weekly Calendar + Conflicts)
  ========================================================= */
  app.get('/api/admin/schedule', requireAdmin, (req, res) => {
    const baseDateStr = String(
      req.query?.date || new Date().toISOString().slice(0, 10)
    ).trim();

    const bookings = db
      .prepare('SELECT * FROM bookings ORDER BY booking_date ASC, id DESC')
      .all()
      .map(mapBookingRow);
    const services = db.prepare('SELECT id, duration FROM services').all();
    const durationByServiceId = new Map(services.map((s) => [s.id, s.duration]));
    const mechanics = db
      .prepare('SELECT * FROM mechanics WHERE is_active = 1')
      .all()
      .map(mapMechanicRow);

    const activeBookings = bookings.filter(
      (b) => b.status !== 'Cancelled' && b.status !== 'Rejected'
    );

    const dayBookings = activeBookings
      .filter((b) => b.bookingDate === baseDateStr)
      .map((b) => ({
        ...b,
        duration: durationByServiceId.get(b.serviceId) || '1 – 2 hrs',
      }));

    // Build 7-day week starting from baseDateStr
    const baseDate = new Date(`${baseDateStr}T00:00:00`);
    const weekDays = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(baseDate.getTime() + i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const dayItems = activeBookings
        .filter((b) => b.bookingDate === iso)
        .map((b) => ({
          ...b,
          duration: durationByServiceId.get(b.serviceId) || '1 – 2 hrs',
        }));
      weekDays.push({
        date: iso,
        label: d.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }),
        bookings: dayItems,
      });
    }

    // Detect mechanic conflicts (same mechanic assigned to >1 booking on same date & time slot)
    const slotKeyCount = new Map();
    const conflicts = [];
    for (const b of activeBookings) {
      if (!b.assignedMechanicId) continue;
      const key = `${b.assignedMechanicId}|${b.bookingDate}|${b.preferredTime}`;
      const list = slotKeyCount.get(key) || [];
      list.push(b);
      slotKeyCount.set(key, list);
    }
    for (const [key, list] of slotKeyCount.entries()) {
      if (list.length > 1) {
        const [, date, slot] = key.split('|');
        conflicts.push({
          mechanicName: list[0].assignedMechanicName,
          date,
          timeSlot: slot,
          bookingCodes: list.map((b) => b.bookingCode),
        });
      }
    }

    // Available slots for baseDateStr (up to 3 bays per slot)
    const capacityPerSlot = Math.max(2, mechanics.length);
    const slotAvailability = WORKSHOP_TIME_SLOTS.map((slot) => {
      const bookedCount = dayBookings.filter(
        (b) => b.preferredTime === slot
      ).length;
      return {
        slot,
        bookedCount,
        capacity: capacityPerSlot,
        availableSlots: Math.max(0, capacityPerSlot - bookedCount),
      };
    });

    res.json({
      date: baseDateStr,
      dayBookings,
      weekDays,
      slotAvailability,
      conflicts,
      mechanics,
    });
  });

  /* =========================================================
     10. REPORTS & ANALYTICS (10 Live DB Reports)
  ========================================================= */
  app.get('/api/admin/reports', requireAdmin, (_req, res) => {
    const bookings = db
      .prepare('SELECT * FROM bookings ORDER BY id DESC')
      .all()
      .map(mapBookingRow);
    const payments = db
      .prepare('SELECT * FROM payments ORDER BY id DESC')
      .all()
      .map(mapPaymentRow);
    const expenses = db
      .prepare('SELECT * FROM expenses ORDER BY expense_date DESC')
      .all()
      .map(mapExpenseRow);
    const mechanics = db
      .prepare('SELECT * FROM mechanics ORDER BY id ASC')
      .all()
      .map(mapMechanicRow);
    const customers = db
      .prepare(
        `SELECT id, full_name, email, mobile, created_at FROM users WHERE role = 'customer' ORDER BY id DESC`
      )
      .all();
    const partsUsage = db
      .prepare(
        `SELECT u.*, p.part_code, p.name AS part_name, p.category, b.booking_code
         FROM inventory_usage u
         JOIN inventory_parts p ON p.id = u.part_id
         LEFT JOIN bookings b ON b.id = u.booking_id
         ORDER BY u.id DESC`
      )
      .all();

    const paymentByBooking = new Map(payments.map((p) => [p.bookingId, p]));
    const todayStr = new Date().toISOString().slice(0, 10);
    const weekAgoStr = new Date(Date.now() - 6 * 86400000)
      .toISOString()
      .slice(0, 10);
    const monthPrefix = todayStr.slice(0, 7);
    const yearPrefix = todayStr.slice(0, 4);

    // 1. Daily booking report (grouped by date, latest 14 days / today highlighted)
    const dailyMap = new Map();
    for (const b of bookings) {
      const d = b.bookingDate;
      const cur = dailyMap.get(d) || {
        date: d,
        total: 0,
        completed: 0,
        pending: 0,
        cancelled: 0,
        revenue: 0,
      };
      cur.total += 1;
      if (b.status === 'Completed') cur.completed += 1;
      if (b.status === 'Pending') cur.pending += 1;
      if (b.status === 'Cancelled' || b.status === 'Rejected')
        cur.cancelled += 1;
      const p = paymentByBooking.get(b.id);
      if (p) cur.revenue += Number(p.amountPaid) || 0;
      dailyMap.set(d, cur);
    }

    // 2. Weekly booking report (last 7 days)
    const weeklyBookings = bookings.filter(
      (b) => b.bookingDate >= weekAgoStr && b.bookingDate <= todayStr
    );

    // 3. Monthly booking report
    const monthlyMap = new Map();
    for (const b of bookings) {
      const m = String(b.bookingDate).slice(0, 7);
      const cur = monthlyMap.get(m) || {
        month: m,
        total: 0,
        completed: 0,
        cancelled: 0,
        revenue: 0,
        expenses: 0,
      };
      cur.total += 1;
      if (b.status === 'Completed') cur.completed += 1;
      if (b.status === 'Cancelled' || b.status === 'Rejected')
        cur.cancelled += 1;
      monthlyMap.set(m, cur);
    }
    for (const p of payments) {
      const m = String(p.paymentDate || p.updatedAt).slice(0, 7);
      const cur = monthlyMap.get(m) || {
        month: m,
        total: 0,
        completed: 0,
        cancelled: 0,
        revenue: 0,
        expenses: 0,
      };
      cur.revenue += Number(p.amountPaid) || 0;
      monthlyMap.set(m, cur);
    }
    for (const e of expenses) {
      const m = String(e.expenseDate).slice(0, 7);
      const cur = monthlyMap.get(m) || {
        month: m,
        total: 0,
        completed: 0,
        cancelled: 0,
        revenue: 0,
        expenses: 0,
      };
      cur.expenses += Number(e.amount) || 0;
      monthlyMap.set(m, cur);
    }

    // 4. Yearly revenue report
    const yearlyMap = new Map();
    for (const p of payments) {
      const y = String(p.paymentDate || p.updatedAt).slice(0, 4);
      const cur = yearlyMap.get(y) || {
        year: y,
        invoicesCount: 0,
        revenue: 0,
        expenses: 0,
        netProfit: 0,
      };
      cur.invoicesCount += 1;
      cur.revenue += Number(p.amountPaid) || 0;
      yearlyMap.set(y, cur);
    }
    for (const e of expenses) {
      const y = String(e.expenseDate).slice(0, 4);
      const cur = yearlyMap.get(y) || {
        year: y,
        invoicesCount: 0,
        revenue: 0,
        expenses: 0,
        netProfit: 0,
      };
      cur.expenses += Number(e.amount) || 0;
      yearlyMap.set(y, cur);
    }
    for (const yr of yearlyMap.values()) {
      yr.netProfit = yr.revenue - yr.expenses;
    }

    // 5. Service performance report
    const svcMap = new Map();
    for (const b of bookings) {
      const cur = svcMap.get(b.serviceTitle) || {
        serviceTitle: b.serviceTitle,
        bookings: 0,
        completed: 0,
        revenue: 0,
      };
      cur.bookings += 1;
      if (b.status === 'Completed') cur.completed += 1;
      const p = paymentByBooking.get(b.id);
      if (p) cur.revenue += Number(p.amountPaid) || 0;
      svcMap.set(b.serviceTitle, cur);
    }

    // 6. Mechanic performance report
    const mechanicPerformance = mechanics.map((m) => {
      const assigned = bookings.filter((b) => b.assignedMechanicId === m.id);
      const completed = assigned.filter((b) => b.status === 'Completed');
      const revenue = assigned.reduce((sum, b) => {
        const p = paymentByBooking.get(b.id);
        return sum + (p ? Number(p.amountPaid) || 0 : 0);
      }, 0);
      return {
        id: m.id,
        name: m.name,
        specialization: m.specialization,
        availability: m.availability,
        assignedCount: assigned.length,
        completedCount: completed.length,
        revenueGenerated: revenue,
      };
    });

    // 7. Customer activity report
    const customerActivity = customers.map((c) => {
      const mobileDigits = normalizePhoneDigits(c.mobile);
      const cBookings = bookings.filter(
        (b) =>
          b.customerId === c.id ||
          (c.email && b.email.toLowerCase() === c.email.toLowerCase()) ||
          (mobileDigits && normalizePhoneDigits(b.phone) === mobileDigits)
      );
      const spent = cBookings.reduce((sum, b) => {
        const p = paymentByBooking.get(b.id);
        return sum + (p ? Number(p.amountPaid) || 0 : 0);
      }, 0);
      return {
        id: c.id,
        fullName: c.full_name,
        phone: c.mobile,
        email: c.email,
        bookings: cBookings.length,
        completed: cBookings.filter((b) => b.status === 'Completed').length,
        totalSpent: spent,
        lastVisit: cBookings[0]?.bookingDate || 'Never',
      };
    });

    // 8. Spare parts usage summary
    const partsUsageSummary = partsUsage.map((u) => ({
      id: u.id,
      partCode: u.part_code,
      partName: u.part_name,
      category: u.category,
      bookingCode: u.booking_code || 'Workshop',
      quantityUsed: u.quantity_used,
      unitPrice: u.unit_price,
      totalValue: (u.quantity_used || 0) * (u.unit_price || 0),
      usedAt: u.used_at,
    }));

    // 9 & 10. Expense & Profit/Loss summary
    const totalRevenue = payments.reduce(
      (sum, p) => sum + (Number(p.amountPaid) || 0),
      0
    );
    const totalExpenses = expenses.reduce(
      (sum, e) => sum + (Number(e.amount) || 0),
      0
    );
    const currentMonthRevenue = payments
      .filter((p) => String(p.paymentDate || p.updatedAt).startsWith(monthPrefix))
      .reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
    const currentMonthExpenses = expenses
      .filter((e) => String(e.expenseDate).startsWith(monthPrefix))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    res.json({
      dailyBookings: Array.from(dailyMap.values()).sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
      weeklyBookings,
      monthlyReport: Array.from(monthlyMap.values()).sort((a, b) =>
        b.month.localeCompare(a.month)
      ),
      yearlyRevenue: Array.from(yearlyMap.values()).sort((a, b) =>
        b.year.localeCompare(a.year)
      ),
      servicePerformance: Array.from(svcMap.values()).sort(
        (a, b) => b.revenue - a.revenue
      ),
      mechanicPerformance,
      customerActivity,
      sparePartsUsage: partsUsageSummary,
      expenseReport: expenses,
      profitAndLoss: {
        currentYear: yearPrefix,
        currentMonth: monthPrefix,
        totalRevenue,
        totalExpenses,
        netProfit: totalRevenue - totalExpenses,
        currentMonthRevenue,
        currentMonthExpenses,
        currentMonthNetProfit: currentMonthRevenue - currentMonthExpenses,
      },
    });
  });

  /* =========================================================
     11. NOTIFICATIONS & ADMIN ACTIVITY HISTORY
  ========================================================= */
  app.get('/api/admin/notifications', requireAdmin, (_req, res) => {
    const bookings = db
      .prepare('SELECT * FROM bookings ORDER BY id DESC')
      .all()
      .map(mapBookingRow);
    const lowStockParts = db
      .prepare('SELECT * FROM inventory_parts WHERE quantity <= min_stock')
      .all()
      .map(mapInventoryPartRow);
    const payments = db
      .prepare('SELECT * FROM payments ORDER BY id DESC')
      .all()
      .map(mapPaymentRow);

    const todayStr = new Date().toISOString().slice(0, 10);
    const notifications = [];

    for (const b of bookings.filter((x) => x.status === 'Pending')) {
      notifications.push({
        id: `pending-${b.id}`,
        type: 'pending_approval',
        severity: 'warning',
        title: `Pending Approval: ${b.bookingCode}`,
        message: `${b.customerName} booked ${b.serviceTitle} for ${b.bikeModel} on ${b.bookingDate}.`,
        timestamp: b.createdAt,
        targetTab: 'bookings',
      });
    }

    for (const b of bookings.filter(
      (x) => x.status === 'Cancelled' || x.status === 'Rejected'
    )) {
      notifications.push({
        id: `cancel-${b.id}`,
        type: 'cancellation',
        severity: 'danger',
        title: `Booking Cancelled: ${b.bookingCode}`,
        message: `${b.customerName} (${b.bikeModel}) booking is marked ${b.status}.`,
        timestamp: b.updatedAt,
        targetTab: 'bookings',
      });
    }

    for (const p of lowStockParts) {
      notifications.push({
        id: `stock-${p.id}`,
        type: 'low_inventory',
        severity: 'danger',
        title: `Low Stock Alert: ${p.name}`,
        message: `Part ${p.partCode} has ${p.quantity} left (minimum threshold: ${p.minStock}).`,
        timestamp: p.lastUpdated,
        targetTab: 'inventory',
      });
    }

    for (const pay of payments.filter((x) => x.paymentStatus !== 'Paid')) {
      notifications.push({
        id: `unpaid-${pay.id}`,
        type: 'unpaid_invoice',
        severity: 'warning',
        title: `Unpaid / Partial Invoice: ${pay.invoiceNumber}`,
        message: `${pay.customerName} has ₹${pay.remainingBalance} remaining balance (${pay.paymentStatus}).`,
        timestamp: pay.updatedAt,
        targetTab: 'payments',
      });
    }

    for (const pay of payments
      .filter((x) => x.paymentStatus === 'Paid')
      .slice(0, 4)) {
      notifications.push({
        id: `paid-${pay.id}`,
        type: 'payment_received',
        severity: 'success',
        title: `Payment Confirmed: ${pay.invoiceNumber}`,
        message: `Received ₹${pay.amountPaid} via ${pay.paymentMethod} from ${pay.customerName}.`,
        timestamp: pay.updatedAt,
        targetTab: 'payments',
      });
    }

    for (const b of bookings.filter(
      (x) =>
        x.bookingDate === todayStr &&
        x.status !== 'Cancelled' &&
        x.status !== 'Rejected' &&
        x.status !== 'Completed'
    )) {
      notifications.push({
        id: `appt-${b.id}`,
        type: 'upcoming_appointment',
        severity: 'info',
        title: `Today's Appointment: ${b.bookingCode}`,
        message: `${b.preferredTime} — ${b.customerName} (${b.bikeModel}, ${b.serviceTitle}).`,
        timestamp: b.bookingDate,
        targetTab: 'schedule',
      });
    }

    const activityLogs = db
      .prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 60')
      .all()
      .map((row) => ({
        id: row.id,
        adminEmail: row.admin_email,
        adminName: row.admin_name,
        action: row.action,
        entityType: row.entity_type,
        entityId: row.entity_id,
        details: row.details,
        createdAt: row.created_at,
      }));

    res.json({ notifications, activityLogs });
  });

  /* =========================================================
     LEGACY /api/admin/revenue (Confirmed Payments Summary)
  ========================================================= */
  app.get('/api/admin/revenue', requireAdmin, (_req, res) => {
    const { payments, bookings, totalRevenue } = computeConfirmedRevenueStats();
    const paidInvoices = payments.filter((p) => Number(p.amountPaid) > 0);
    const unpaidInvoices = payments.filter((p) => p.paymentStatus !== 'Paid');
    const averageTicket =
      paidInvoices.length > 0
        ? Math.round(totalRevenue / paidInvoices.length)
        : 0;

    const monthBuckets = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', {
        month: 'short',
        year: '2-digit',
      });
      monthBuckets.push({ month: ym, label, revenue: 0, count: 0 });
    }

    for (const p of paidInvoices) {
      const ym = String(p.paymentDate || p.updatedAt).slice(0, 7);
      const bucket = monthBuckets.find((m) => m.month === ym);
      if (bucket) {
        bucket.revenue += Number(p.amountPaid) || 0;
        bucket.count += 1;
      }
    }

    const bookingById = new Map(bookings.map((b) => [b.id, b]));
    const byServiceMap = new Map();
    for (const p of paidInvoices) {
      const b = bookingById.get(p.bookingId);
      const svc = b?.serviceTitle || p.serviceDescription;
      const entry = byServiceMap.get(svc) || {
        serviceTitle: svc,
        revenue: 0,
        count: 0,
      };
      entry.revenue += Number(p.amountPaid) || 0;
      entry.count += 1;
      byServiceMap.set(svc, entry);
    }

    res.json({
      summary: {
        totalRevenue,
        completedServiceRevenue: totalRevenue,
        completedPaidCount: paidInvoices.length,
        completedUnpaidCount: unpaidInvoices.length,
        completedUnpaidRevenue: unpaidInvoices.reduce(
          (sum, p) => sum + (Number(p.remainingBalance) || 0),
          0
        ),
        averageTicket,
      },
      monthlyRevenue: monthBuckets,
      revenueByService: Array.from(byServiceMap.values()).sort(
        (a, b) => b.revenue - a.revenue
      ),
      paidBookings: bookings.filter((b) => b.paymentStatus === 'Paid'),
    });
  });

  /* =========================================================
     WEBSITE SETTINGS
  ========================================================= */
  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    res.json({ settings: getWorkshopSettings() });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const current = getWorkshopSettings();
    const next = {
      name: String(req.body?.name ?? current.name).trim(),
      city: String(req.body?.city ?? current.city).trim(),
      state: String(req.body?.state ?? current.state).trim(),
      tagline: String(req.body?.tagline ?? current.tagline).trim(),
      heroPitch: String(req.body?.heroPitch ?? current.heroPitch).trim(),
      phoneDisplay: String(
        req.body?.phoneDisplay ?? current.phoneDisplay
      ).trim(),
      phoneHref: String(req.body?.phoneHref ?? current.phoneHref).trim(),
      whatsappNumber: String(
        req.body?.whatsappNumber ?? current.whatsappNumber
      )
        .replace(/\D/g, '')
        .trim(),
      email: String(req.body?.email ?? current.email).trim(),
      addressLine1: String(
        req.body?.addressLine1 ?? current.addressLine1
      ).trim(),
      addressLine2: String(
        req.body?.addressLine2 ?? current.addressLine2
      ).trim(),
      hours: Array.isArray(req.body?.hours) ? req.body.hours : current.hours,
    };

    if (!next.name || !next.phoneDisplay || !isValidEmail(next.email)) {
      return res.status(400).json({
        error: 'Workshop name, valid email, and phone display are required.',
      });
    }

    db.prepare(
      `INSERT INTO settings (key, value_json, updated_at)
       VALUES ('workshop', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(JSON.stringify(next), new Date().toISOString());

    logAdminActivity({
      adminEmail: req.admin.email,
      adminName: req.admin.fullName,
      action: 'Updated Website Settings',
      entityType: 'settings',
      details: `Updated workshop profile (${next.name}, ${next.phoneDisplay})`,
    });

    return res.json({ settings: next });
  });

  return app;
}
