import type {
  BookingRecord,
  BookingStatus,
  ExpenseRecord,
  InventoryPart,
  MechanicRecord,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  ServiceItem,
  WorkshopSettings,
} from '../data/garageData';

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  mobile: string;
  address?: string;
  profilePhoto?: string;
  role: 'admin';
}

export interface DashboardStatsResponse {
  stats: {
    totalBookings: number;
    todaysBookings: number;
    pendingBookings: number;
    approvedBookings: number;
    inProgressServices: number;
    completedServices: number;
    cancelledBookings: number;
    totalCustomers: number;
    totalMechanics: number;
    activeMechanics: number;
    totalRevenue: number;
    pendingPayments: number;
    monthlyExpenses: number;
    totalExpenses: number;
    netProfit: number;
    lowStockCount: number;
  };
  monthlyRevenue: {
    month: string;
    label: string;
    revenue: number;
    expenses: number;
    netProfit: number;
    bookings: number;
    completed: number;
  }[];
  weeklyBookings: {
    date: string;
    label: string;
    count: number;
  }[];
  servicePopularity: {
    serviceTitle: string;
    count: number;
    revenue: number;
  }[];
  bookingsByStatus: {
    status: BookingStatus;
    count: number;
  }[];
  recentBookings: BookingRecord[];
  todaysSchedule: BookingRecord[];
  latestCustomers: {
    id: number;
    fullName: string;
    email: string;
    mobile: string;
    createdAt: string;
  }[];
}

export interface CustomerSummary {
  id: number;
  fullName: string;
  email: string;
  mobile: string;
  address?: string;
  profilePhoto?: string;
  notes?: string;
  createdAt: string;
  bookingCount: number;
  completedCount: number;
  totalSpent: number;
  lastBookingDate: string | null;
}

export interface CustomerVehicleHistory {
  vehicleNumber: string;
  bikeBrand: string;
  bikeModel: string;
  bikeType: string;
  manufacturingYear: string;
  kilometresDriven: string;
  lastServiced: string;
}

export interface InventoryUsageRecord {
  id: number;
  part_id: number;
  booking_id: number | null;
  quantity_used: number;
  unit_price: number;
  note: string;
  used_at: string;
  part_code: string;
  part_name: string;
  booking_code?: string | null;
}

export interface InvoicePayload {
  workshop: WorkshopSettings;
  booking: BookingRecord;
  payment: PaymentRecord | null;
  partsUsed: {
    id: number;
    part_code: string;
    part_name: string;
    brand: string;
    quantity_used: number;
    unit_price: number;
    used_at: string;
  }[];
}

export interface ScheduleResponse {
  date: string;
  dayBookings: (BookingRecord & { duration: string })[];
  weekDays: {
    date: string;
    label: string;
    bookings: (BookingRecord & { duration: string })[];
  }[];
  slotAvailability: {
    slot: string;
    bookedCount: number;
    capacity: number;
    availableSlots: number;
  }[];
  conflicts: {
    mechanicName: string;
    date: string;
    timeSlot: string;
    bookingCodes: string[];
  }[];
  mechanics: MechanicRecord[];
}

export interface ReportsResponse {
  dailyBookings: {
    date: string;
    total: number;
    completed: number;
    pending: number;
    cancelled: number;
    revenue: number;
  }[];
  weeklyBookings: BookingRecord[];
  monthlyReport: {
    month: string;
    total: number;
    completed: number;
    cancelled: number;
    revenue: number;
    expenses: number;
  }[];
  yearlyRevenue: {
    year: string;
    invoicesCount: number;
    revenue: number;
    expenses: number;
    netProfit: number;
  }[];
  servicePerformance: {
    serviceTitle: string;
    bookings: number;
    completed: number;
    revenue: number;
  }[];
  mechanicPerformance: {
    id: number;
    name: string;
    specialization: string;
    availability: string;
    assignedCount: number;
    completedCount: number;
    revenueGenerated: number;
  }[];
  customerActivity: {
    id: number;
    fullName: string;
    phone: string;
    email: string;
    bookings: number;
    completed: number;
    totalSpent: number;
    lastVisit: string;
  }[];
  sparePartsUsage: {
    id: number;
    partCode: string;
    partName: string;
    category: string;
    bookingCode: string;
    quantityUsed: number;
    unitPrice: number;
    totalValue: number;
    usedAt: string;
  }[];
  expenseReport: ExpenseRecord[];
  profitAndLoss: {
    currentYear: string;
    currentMonth: string;
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    currentMonthRevenue: number;
    currentMonthExpenses: number;
    currentMonthNetProfit: number;
  };
}

export interface NotificationItem {
  id: string;
  type: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  title: string;
  message: string;
  timestamp: string;
  targetTab: string;
}

export interface ActivityLogItem {
  id: number;
  adminEmail: string;
  adminName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface TrackedBookingResult {
  id: number;
  bookingCode: string;
  vehicleNumber: string;
  bikeBrand?: string;
  bikeType: string;
  bikeCategory: 'scooter' | 'motorcycle';
  bikeModel: string;
  serviceTitle: string;
  assignedMechanicName?: string;
  status: BookingStatus;
  bay: string;
  mechanicNote: string;
  bookingDate: string;
  preferredTime: string;
  estimatedMinPrice: number;
  estimatedMaxPrice: number;
  finalPrice: number;
  paymentStatus: PaymentStatus;
  updatedAt: string;
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string' && data.error
        ? data.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

/* ---------------- Public Customer APIs ---------------- */

export async function fetchPublicServices(): Promise<ServiceItem[]> {
  const data = await apiRequest<{ services: ServiceItem[] }>('/api/services');
  return data.services;
}

export async function fetchPublicSettings(): Promise<WorkshopSettings> {
  const data = await apiRequest<{ settings: WorkshopSettings }>('/api/settings');
  return data.settings;
}

export async function createPublicBooking(payload: {
  customerName: string;
  phone: string;
  email?: string;
  customerAddress?: string;
  vehicleNumber?: string;
  bikeBrand?: string;
  bikeType: string;
  bikeCategory: 'scooter' | 'motorcycle';
  bikeModel: string;
  manufacturingYear?: string;
  kilometresDriven?: string;
  serviceId: string;
  additionalProblems?: string;
  estimatedMinPrice?: number;
  estimatedMaxPrice?: number;
  bookingDate: string;
  preferredTime: string;
  notes?: string;
}): Promise<BookingRecord> {
  const data = await apiRequest<{ booking: BookingRecord }>('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.booking;
}

export async function trackBookingByQuery(
  query: string
): Promise<TrackedBookingResult | null> {
  const data = await apiRequest<{ booking: TrackedBookingResult | null }>(
    `/api/bookings/track?q=${encodeURIComponent(query.trim())}`
  );
  return data.booking;
}

export async function submitEnquiry(payload: {
  fullName: string;
  mobileNumber: string;
  email: string;
  bikeBrand: string;
  bikeModel: string;
  enquiryType: string;
  subject: string;
  message: string;
}): Promise<{ referenceId: string; createdAt: string }> {
  return apiRequest<{ referenceId: string; createdAt: string }>(
    '/api/enquiries',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

/* ---------------- Admin Auth & Profile APIs ---------------- */

export async function adminLogin(
  email: string,
  password: string
): Promise<AdminUser> {
  const data = await apiRequest<{ admin: AdminUser }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return data.admin;
}

export async function adminLogout(): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/admin/logout', { method: 'POST' });
}

export async function fetchAdminMe(): Promise<AdminUser> {
  const data = await apiRequest<{ admin: AdminUser }>('/api/admin/me');
  return data.admin;
}

export async function updateAdminProfile(payload: {
  fullName: string;
  mobile: string;
  address: string;
  profilePhoto: string;
}): Promise<AdminUser> {
  const data = await apiRequest<{ admin: AdminUser }>('/api/admin/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.admin;
}

export async function changeAdminPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/admin/profile/password', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/* ---------------- Dashboard, Bookings & Parts ---------------- */

export async function fetchAdminDashboard(): Promise<DashboardStatsResponse> {
  return apiRequest<DashboardStatsResponse>('/api/admin/dashboard');
}

export async function fetchAdminBookings(params?: {
  search?: string;
  status?: string;
  mechanicId?: string;
}): Promise<BookingRecord[]> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.status && params.status !== 'All') qs.set('status', params.status);
  if (params?.mechanicId) qs.set('mechanicId', params.mechanicId);
  const query = qs.toString();
  const data = await apiRequest<{ bookings: BookingRecord[] }>(
    `/api/admin/bookings${query ? `?${query}` : ''}`
  );
  return data.bookings;
}

export async function fetchAdminBookingDetail(id: number): Promise<{
  booking: BookingRecord;
  partsUsed: {
    id: number;
    part_code: string;
    part_name: string;
    brand: string;
    quantity_used: number;
    unit_price: number;
    note: string;
    used_at: string;
  }[];
  payment: PaymentRecord | null;
}> {
  return apiRequest(`/api/admin/bookings/${id}`);
}

export async function updateAdminBooking(
  id: number,
  updates: Partial<{
    customerName: string;
    phone: string;
    email: string;
    customerAddress: string;
    vehicleNumber: string;
    bikeBrand: string;
    bikeType: string;
    bikeModel: string;
    manufacturingYear: string;
    kilometresDriven: string;
    additionalProblems: string;
    bookingDate: string;
    preferredTime: string;
    notes: string;
    internalNotes: string;
    assignedMechanicId: number | null;
    status: BookingStatus;
    finalPrice: number;
    bay: string;
    mechanicNote: string;
  }>
): Promise<BookingRecord> {
  const data = await apiRequest<{ booking: BookingRecord }>(
    `/api/admin/bookings/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
  return data.booking;
}

export async function issuePartToBooking(
  bookingId: number,
  payload: { partId: number; quantity: number; note?: string }
): Promise<{ ok: boolean; remainingStock: number }> {
  return apiRequest(`/api/admin/bookings/${bookingId}/parts`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminBooking(id: number): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/admin/bookings/${id}`, {
    method: 'DELETE',
  });
}

/* ---------------- Mechanics ---------------- */

export async function fetchAdminMechanics(): Promise<MechanicRecord[]> {
  const data = await apiRequest<{ mechanics: MechanicRecord[] }>(
    '/api/admin/mechanics'
  );
  return data.mechanics;
}

export async function fetchAdminMechanicHistory(id: number): Promise<{
  mechanic: MechanicRecord;
  history: BookingRecord[];
}> {
  return apiRequest(`/api/admin/mechanics/${id}`);
}

export async function createAdminMechanic(payload: {
  name: string;
  phone: string;
  email: string;
  specialization: string;
  experienceYears: number;
  availability: string;
  profilePhoto: string;
}): Promise<MechanicRecord> {
  const data = await apiRequest<{ mechanic: MechanicRecord }>(
    '/api/admin/mechanics',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return data.mechanic;
}

export async function updateAdminMechanic(
  id: number,
  payload: Partial<MechanicRecord>
): Promise<MechanicRecord> {
  const data = await apiRequest<{ mechanic: MechanicRecord }>(
    `/api/admin/mechanics/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.mechanic;
}

export async function deleteAdminMechanic(id: number): Promise<void> {
  await apiRequest(`/api/admin/mechanics/${id}`, { method: 'DELETE' });
}

/* ---------------- Inventory ---------------- */

export async function fetchAdminInventory(params?: {
  search?: string;
  category?: string;
  lowStockOnly?: boolean;
}): Promise<{
  parts: InventoryPart[];
  lowStockCount: number;
  usageLogs: InventoryUsageRecord[];
}> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.category && params.category !== 'All')
    qs.set('category', params.category);
  if (params?.lowStockOnly) qs.set('lowStockOnly', 'true');
  const query = qs.toString();
  return apiRequest(`/api/admin/inventory${query ? `?${query}` : ''}`);
}

export async function createAdminPart(
  payload: Omit<InventoryPart, 'id' | 'lastUpdated' | 'createdAt' | 'isLowStock'>
): Promise<InventoryPart> {
  const data = await apiRequest<{ part: InventoryPart }>(
    '/api/admin/inventory',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return data.part;
}

export async function updateAdminPart(
  id: number,
  payload: Partial<InventoryPart>
): Promise<InventoryPart> {
  const data = await apiRequest<{ part: InventoryPart }>(
    `/api/admin/inventory/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.part;
}

export async function logAdminPartUsage(
  id: number,
  payload: { quantityUsed: number; bookingId?: number | null; note?: string }
): Promise<InventoryPart> {
  const data = await apiRequest<{ part: InventoryPart }>(
    `/api/admin/inventory/${id}/usage`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return data.part;
}

export async function deleteAdminPart(id: number): Promise<void> {
  await apiRequest(`/api/admin/inventory/${id}`, { method: 'DELETE' });
}

/* ---------------- Customers ---------------- */

export async function fetchAdminCustomers(
  search?: string
): Promise<CustomerSummary[]> {
  const qs = search ? `?search=${encodeURIComponent(search)}` : '';
  const data = await apiRequest<{ customers: CustomerSummary[] }>(
    `/api/admin/customers${qs}`
  );
  return data.customers;
}

export async function fetchAdminCustomerDetails(id: number): Promise<{
  customer: CustomerSummary;
  bookings: BookingRecord[];
  vehicles: CustomerVehicleHistory[];
  payments: PaymentRecord[];
}> {
  return apiRequest(`/api/admin/customers/${id}`);
}

export async function updateAdminCustomer(
  id: number,
  payload: { address?: string; notes?: string; mobile?: string }
): Promise<void> {
  await apiRequest(`/api/admin/customers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

/* ---------------- Payments & Billing ---------------- */

export async function fetchAdminPayments(params?: {
  search?: string;
  status?: string;
}): Promise<{
  payments: PaymentRecord[];
  unbilledBookings: BookingRecord[];
  summary: {
    totalCollected: number;
    totalPendingBalance: number;
    paidCount: number;
    partialCount: number;
    unpaidCount: number;
  };
}> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.status && params.status !== 'All') qs.set('status', params.status);
  const query = qs.toString();
  return apiRequest(`/api/admin/payments${query ? `?${query}` : ''}`);
}

export async function saveAdminPayment(payload: {
  bookingId: number;
  serviceDescription?: string;
  serviceAmount: number;
  partsCharges: number;
  labourCharges: number;
  discount: number;
  amountPaid: number;
  paymentDate: string;
  paymentMethod: PaymentMethod | string;
  paymentStatus?: PaymentStatus;
  notes?: string;
}): Promise<PaymentRecord> {
  const data = await apiRequest<{ payment: PaymentRecord }>(
    '/api/admin/payments',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return data.payment;
}

export async function fetchBookingInvoice(
  bookingId: number
): Promise<InvoicePayload> {
  return apiRequest(`/api/admin/payments/${bookingId}/invoice`);
}

/* ---------------- Expenses ---------------- */

export async function fetchAdminExpenses(params?: {
  category?: string;
  search?: string;
}): Promise<{
  expenses: ExpenseRecord[];
  summary: {
    totalRevenue: number;
    totalExpenses: number;
    monthlyExpenses: number;
    netProfit: number;
  };
}> {
  const qs = new URLSearchParams();
  if (params?.category && params.category !== 'All')
    qs.set('category', params.category);
  if (params?.search) qs.set('search', params.search);
  const query = qs.toString();
  return apiRequest(`/api/admin/expenses${query ? `?${query}` : ''}`);
}

export async function createAdminExpense(payload: {
  category: string;
  description: string;
  amount: number;
  expenseDate: string;
  paymentMethod: string;
}): Promise<ExpenseRecord> {
  const data = await apiRequest<{ expense: ExpenseRecord }>(
    '/api/admin/expenses',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return data.expense;
}

export async function updateAdminExpense(
  id: number,
  payload: Partial<ExpenseRecord>
): Promise<ExpenseRecord> {
  const data = await apiRequest<{ expense: ExpenseRecord }>(
    `/api/admin/expenses/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.expense;
}

export async function deleteAdminExpense(id: number): Promise<void> {
  await apiRequest(`/api/admin/expenses/${id}`, { method: 'DELETE' });
}

/* ---------------- Services ---------------- */

export async function fetchAdminServices(): Promise<ServiceItem[]> {
  const data = await apiRequest<{ services: ServiceItem[] }>(
    '/api/admin/services'
  );
  return data.services;
}

export async function createAdminService(
  payload: Omit<ServiceItem, 'id'>
): Promise<ServiceItem> {
  const data = await apiRequest<{ service: ServiceItem }>(
    '/api/admin/services',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return data.service;
}

export async function updateAdminService(
  id: string,
  payload: Partial<Omit<ServiceItem, 'id'>>
): Promise<ServiceItem> {
  const data = await apiRequest<{ service: ServiceItem }>(
    `/api/admin/services/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.service;
}

export async function deleteAdminService(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/services/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

/* ---------------- Schedule, Reports, Notifications, Settings ---------------- */

export async function fetchAdminSchedule(
  date?: string
): Promise<ScheduleResponse> {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiRequest(`/api/admin/schedule${qs}`);
}

export async function fetchAdminReports(): Promise<ReportsResponse> {
  return apiRequest('/api/admin/reports');
}

export async function fetchAdminNotifications(): Promise<{
  notifications: NotificationItem[];
  activityLogs: ActivityLogItem[];
}> {
  return apiRequest('/api/admin/notifications');
}

export interface RevenueReportResponse {
  summary: {
    totalRevenue: number;
    completedServiceRevenue: number;
    completedPaidCount: number;
    completedUnpaidCount: number;
    completedUnpaidRevenue: number;
    averageTicket: number;
  };
  monthlyRevenue: {
    month: string;
    label: string;
    revenue: number;
    count: number;
  }[];
  revenueByService: {
    serviceTitle: string;
    revenue: number;
    count: number;
  }[];
  paidBookings: BookingRecord[];
}

export async function fetchAdminRevenue(): Promise<RevenueReportResponse> {
  return apiRequest<RevenueReportResponse>('/api/admin/revenue');
}

export async function fetchAdminSettings(): Promise<WorkshopSettings> {
  const data = await apiRequest<{ settings: WorkshopSettings }>(
    '/api/admin/settings'
  );
  return data.settings;
}

export async function updateAdminSettings(
  payload: Partial<WorkshopSettings>
): Promise<WorkshopSettings> {
  const data = await apiRequest<{ settings: WorkshopSettings }>(
    '/api/admin/settings',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.settings;
}
