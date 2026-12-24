import { useEffect, useRef, useState } from 'react';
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
import {
  INITIAL_TRACKER_RECORDS,
  normalizeVehicleNumber,
  saveEstimateToSession,
  type ServiceId,
  type TrackerRecord,
} from './data/garageData';

const STORAGE_KEY = 'pearl_city_bike_care_bookings_v1';

function loadStoredBookings(): TrackerRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TrackerRecord[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  // Shared selection between Services, Price Estimator, and Booking Form
  const [selectedVehicleId, setSelectedVehicleId] =
    useState<string>('commuter-bike');
  const [selectedServiceId, setSelectedServiceId] =
    useState<ServiceId>('oil-change');

  // Tracker records: user bookings persisted in localStorage + editable sample jobs
  const [customBookings, setCustomBookings] = useState<TrackerRecord[]>(() =>
    loadStoredBookings()
  );
  const [trackerFocusPlate, setTrackerFocusPlate] = useState<string>('');
  const [trackerRevision, setTrackerRevision] = useState<number>(0);

  // Google Maps demo key quota notice state
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setMapsQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const allTrackerRecords: TrackerRecord[] = [
    ...customBookings,
    ...INITIAL_TRACKER_RECORDS.filter(
      (sample) =>
        !customBookings.some(
          (custom) =>
            normalizeVehicleNumber(custom.vehicleNumber) ===
            normalizeVehicleNumber(sample.vehicleNumber)
        )
    ),
  ];

  const startEstimateSignInFlow = (
    vehicleId: string,
    serviceId: ServiceId
  ) => {
    saveEstimateToSession(vehicleId, serviceId);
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

  const handleBookingCreated = (newRecord: TrackerRecord) => {
    setCustomBookings((prev) => {
      const updated = [
        newRecord,
        ...prev.filter(
          (item) =>
            normalizeVehicleNumber(item.vehicleNumber) !==
            normalizeVehicleNumber(newRecord.vehicleNumber)
        ),
      ];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors gracefully
      }
      return updated;
    });
  };

  const handleTrackVehicle = (vehicleNumber: string) => {
    setTrackerFocusPlate(vehicleNumber);
    setTrackerRevision((prev) => prev + 1);
    navigate('/track');
  };

  return (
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
              element={<ServicesSection onSelectService={handleSelectService} />}
            />
            <Route
              path="/estimate"
              element={
                <PriceEstimator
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
                  selectedVehicleId={selectedVehicleId}
                  selectedServiceId={selectedServiceId}
                  onVehicleChange={setSelectedVehicleId}
                  onServiceChange={setSelectedServiceId}
                  onBookingCreated={handleBookingCreated}
                  onTrackVehicle={handleTrackVehicle}
                />
              }
            />
            <Route
              path="/track"
              element={
                <ServiceTracker
                  key={trackerRevision}
                  records={allTrackerRecords}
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
  );
}
