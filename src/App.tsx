import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import ServicesSection from './components/ServicesSection';
import PriceEstimator from './components/PriceEstimator';
import BookingSection from './components/BookingSection';
import ServiceTracker from './components/ServiceTracker';
import GallerySection from './components/GallerySection';
import ReviewsSection from './components/ReviewsSection';
import EnquirySection from './components/EnquirySection';
import AboutContactSection from './components/AboutContactSection';
import Footer from './components/Footer';
import MobileStickyBar from './components/MobileStickyBar';
import FloatingActions from './components/FloatingActions';
import AdminLoginPage from './components/admin/AdminLoginPage';
import AdminDashboard from './components/admin/AdminDashboard';
import {
  GARAGE_CONFIG,
  SERVICES,
  saveEstimateToSession,
  type ServiceId,
  type ServiceItem,
  type WorkshopSettings,
} from './data/garageData';
import {
  fetchPublicServices,
  fetchPublicSettings,
  type AdminUser,
} from './lib/api';
import { WorkshopSettingsContext } from './context/WorkshopContext';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  const isAdminRoute = location.pathname.startsWith('/admin');

  // Live services & settings synced from backend SQLite
  const [services, setServices] = useState<ServiceItem[]>(SERVICES);
  const [workshopSettings, setWorkshopSettings] = useState<WorkshopSettings>({
    name: GARAGE_CONFIG.name,
    city: GARAGE_CONFIG.city,
    state: GARAGE_CONFIG.state,
    tagline: GARAGE_CONFIG.tagline,
    heroPitch: GARAGE_CONFIG.heroPitch,
    phoneDisplay: GARAGE_CONFIG.phoneDisplay,
    phoneHref: GARAGE_CONFIG.phoneHref,
    whatsappNumber: GARAGE_CONFIG.whatsappNumber,
    email: GARAGE_CONFIG.email,
    addressLine1: GARAGE_CONFIG.addressLine1,
    addressLine2: GARAGE_CONFIG.addressLine2,
    hours: GARAGE_CONFIG.hours,
  });

  // Shared selection between Services, Price Estimator, and Booking Form
  const [selectedVehicleId, setSelectedVehicleId] =
    useState<string>('commuter-bike');
  const [selectedServiceId, setSelectedServiceId] =
    useState<ServiceId>('oil-change');

  // Tracker focus query when redirected from /book
  const [trackerFocusPlate, setTrackerFocusPlate] = useState<string>('');
  const [trackerRevision, setTrackerRevision] = useState<number>(0);

  // Authenticated admin user state (verified via HttpOnly cookie on /api/admin/me)
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  // Google Maps demo key quota notice state
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);

  const refreshServices = useCallback(async () => {
    try {
      const liveServices = await fetchPublicServices();
      if (Array.isArray(liveServices) && liveServices.length > 0) {
        setServices(liveServices);
      }
    } catch {
      // Keep default SERVICES if backend is temporarily unreachable
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const liveSettings = await fetchPublicSettings();
      if (liveSettings && liveSettings.name) {
        setWorkshopSettings(liveSettings);
      }
    } catch {
      // Keep default settings if backend is unreachable
    }
  }, []);

  useEffect(() => {
    void refreshServices();
    void refreshSettings();
  }, [refreshServices, refreshSettings]);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setMapsQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const startEstimateSignInFlow = (
    vehicleId: string,
    serviceId: ServiceId
  ) => {
    saveEstimateToSession(vehicleId, serviceId, services);
    window.location.href = '/signin.html';
  };

  const handleSelectService = (
    serviceId: ServiceId,
    mode: 'estimate' | 'book'
  ) => {
    setSelectedServiceId(serviceId);
    if (mode === 'estimate') {
      navigate('/estimate');
      return;
    }
    startEstimateSignInFlow(selectedVehicleId, serviceId);
  };

  const handleTrackVehicle = (queryValue: string) => {
    setTrackerFocusPlate(queryValue);
    setTrackerRevision((prev) => prev + 1);
    navigate(`/track?q=${encodeURIComponent(queryValue)}`);
  };

  if (isAdminRoute) {
    return (
      <Routes location={location}>
        <Route
          path="/admin"
          element={<AdminLoginPage onLoginSuccess={setAdminUser} />}
        />
        <Route
          path="/admin/dashboard"
          element={
            <AdminDashboard
              adminUser={adminUser}
              onAdminUserChange={setAdminUser}
              onServicesUpdated={() => void refreshServices()}
              onSettingsUpdated={(next) => setWorkshopSettings(next)}
            />
          }
        />
        <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
      </Routes>
    );
  }

  return (
    <WorkshopSettingsContext.Provider value={workshopSettings}>
      <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#141518]">
      <button
        type="button"
        onClick={() => mainRef.current?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#F05A1A] focus:text-white focus:font-semibold"
      >
        Skip to main content
      </button>

      <Navbar />

      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="flex-1 flex flex-col pt-14 md:pt-16 focus:outline-none"
      >
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <div
          key={location.pathname}
          className="page-transition flex-1 flex flex-col"
        >
          <Routes location={location}>
            <Route
              path="/"
              element={
                <HeroSection
                  onBookService={(serviceId) =>
                    handleSelectService(serviceId, 'book')
                  }
                />
              }
            />
            <Route
              path="/services"
              element={
                <ServicesSection
                  services={services}
                  onSelectService={handleSelectService}
                />
              }
            />
            <Route
              path="/estimate"
              element={
                <PriceEstimator
                  services={services}
                  vehicleId={selectedVehicleId}
                  serviceId={selectedServiceId}
                  onVehicleChange={setSelectedVehicleId}
                  onServiceChange={setSelectedServiceId}
                  onBookEstimate={(vId, sId) =>
                    startEstimateSignInFlow(vId, sId)
                  }
                />
              }
            />
            <Route
              path="/book"
              element={
                <BookingSection
                  services={services}
                  selectedVehicleId={selectedVehicleId}
                  selectedServiceId={selectedServiceId}
                  onVehicleChange={setSelectedVehicleId}
                  onServiceChange={setSelectedServiceId}
                  onTrackVehicle={handleTrackVehicle}
                />
              }
            />
            <Route
              path="/track"
              element={
                <ServiceTracker
                  key={trackerRevision}
                  initialQuery={trackerFocusPlate}
                />
              }
            />
            <Route path="/gallery" element={<GallerySection />} />
            <Route path="/reviews" element={<ReviewsSection />} />
            <Route path="/enquiry" element={<EnquirySection />} />
            <Route path="/contact" element={<AboutContactSection />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>

      <Footer />

      <FloatingActions />

      <MobileStickyBar />
      </div>
    </WorkshopSettingsContext.Provider>
  );
}
