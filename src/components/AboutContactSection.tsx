import { useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  Pin,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Clock,
  Phone,
  MessageCircle,
  Mail,
  ExternalLink,
} from 'lucide-react';
import { GARAGE_CONFIG, buildWhatsAppUrl } from '../data/garageData';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';

export default function AboutContactSection() {
  const [infoOpen, setInfoOpen] = useState(true);
  const [mapLoadFailed, setMapLoadFailed] = useState(false);

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${GARAGE_CONFIG.coordinates.lat},${GARAGE_CONFIG.coordinates.lng}`;

  return (
    <section
      id="contact"
      className="bg-[#141518] text-white pt-16 sm:pt-24 pb-24 md:pb-12"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pb-14 border-b border-white/10">
          {/* About + Contact details */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
                About &amp; Contact
              </h2>
              <p className="text-base text-neutral-300 leading-relaxed mb-8">
                Serving car and two-wheeler riders across {GARAGE_CONFIG.city}{' '}
                since {GARAGE_CONFIG.establishedYear}. Our mechanics focus on
                practical diagnostics, honest rupee quotes, and getting you back
                on the road safely—without unnecessary replacements.
              </p>

              {/* Quick garage proof figures */}
              <div className="grid grid-cols-2 gap-6 pb-8 mb-8 border-b border-white/10">
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                    {GARAGE_CONFIG.experienceYears}
                  </p>
                  <p className="text-sm text-neutral-400 mt-0.5">
                    Years in Thoothukudi
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                    {GARAGE_CONFIG.vehiclesServiced}
                  </p>
                  <p className="text-sm text-neutral-400 mt-0.5">
                    Cars &amp; bikes serviced
                  </p>
                </div>
              </div>

              {/* Address, Hours, Phone, WhatsApp */}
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
                      {GARAGE_CONFIG.addressLine2} – {GARAGE_CONFIG.pincode}
                    </p>
                    <p className="text-sm text-neutral-400 mt-0.5">
                      {GARAGE_CONFIG.landmark}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Clock
                    className="w-5 h-5 text-[#F05A1A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    {GARAGE_CONFIG.hours.map((row) => (
                      <p key={row.label} className="text-neutral-200">
                        <span className="font-semibold text-white">
                          {row.label}:
                        </span>{' '}
                        {row.time}
                      </p>
                    ))}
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
                    className="text-neutral-200 hover:text-[#F5A07A] transition-colors"
                  >
                    {GARAGE_CONFIG.email}
                  </a>
                </div>
              </address>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <a
                href={`tel:${GARAGE_CONFIG.phoneHref}`}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                Call Garage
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

          {/* Interactive Google Map embed */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="relative w-full h-[360px] sm:h-[420px] lg:h-full lg:min-h-[440px] rounded-2xl overflow-hidden border border-white/10 bg-[#1E2025]">
              {MAPS_API_KEY && !mapLoadFailed ? (
                <APIProvider
                  apiKey={MAPS_API_KEY}
                  language="en"
                  region="IN"
                  onError={() => setMapLoadFailed(true)}
                >
                  <GoogleMap
                    defaultCenter={GARAGE_CONFIG.coordinates}
                    defaultZoom={15}
                    mapId="DEMO_MAP_ID"
                    internalUsageAttributionIds={[
                      'gmp_mcp_codeassist_v1_aistudio',
                    ]}
                    gestureHandling="cooperative"
                    disableDefaultUI={false}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <AdvancedMarker
                      position={GARAGE_CONFIG.coordinates}
                      title={GARAGE_CONFIG.name}
                      onClick={() => setInfoOpen(true)}
                    >
                      <Pin
                        background="#F05A1A"
                        borderColor="#141518"
                        glyphColor="#FFFFFF"
                      />
                    </AdvancedMarker>

                    {infoOpen && (
                      <InfoWindow
                        position={GARAGE_CONFIG.coordinates}
                        onCloseClick={() => setInfoOpen(false)}
                        pixelOffset={[0, -34]}
                      >
                        <div className="p-1 text-[#141518] max-w-[220px]">
                          <p className="font-display font-bold text-sm">
                            {GARAGE_CONFIG.name}
                          </p>
                          <p className="text-xs text-neutral-600 mt-0.5 leading-snug">
                            {GARAGE_CONFIG.addressLine1}, {GARAGE_CONFIG.city}
                          </p>
                          <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#D84B10] hover:underline mt-2"
                          >
                            Get Directions
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </div>
                      </InfoWindow>
                    )}
                  </GoogleMap>
                </APIProvider>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <MapPin
                    className="w-10 h-10 text-[#F05A1A] mb-3"
                    aria-hidden="true"
                  />
                  <p className="font-display text-lg font-bold text-white">
                    {GARAGE_CONFIG.addressLine1}
                  </p>
                  <p className="text-sm text-neutral-400 mt-1 mb-5">
                    {GARAGE_CONFIG.addressLine2} – {GARAGE_CONFIG.pincode}
                  </p>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    Open in Google Maps
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
            <p className="text-xs text-neutral-500 mt-2.5 flex items-center justify-between gap-4">
              <span>
                Sample location pin in Millerpuram, {GARAGE_CONFIG.city}. Replace coordinates with your exact garage pin.
              </span>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-neutral-300 hover:text-[#F5A07A] whitespace-nowrap inline-flex items-center gap-1"
              >
                Directions
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </p>
          </div>
        </div>

        {/* Quiet footer */}
        <footer className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-neutral-400">
          <p>
            © {new Date().getFullYear()} {GARAGE_CONFIG.name}. All rights
            reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href="#services" className="hover:text-white transition-colors">
              Services
            </a>
            <a href="#estimator" className="hover:text-white transition-colors">
              Estimator
            </a>
            <a href="#book" className="hover:text-white transition-colors">
              Book
            </a>
            <a href="#tracker" className="hover:text-white transition-colors">
              Track
            </a>
          </div>
        </footer>
      </div>
    </section>
  );
}
