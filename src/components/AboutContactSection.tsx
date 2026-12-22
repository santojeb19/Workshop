import { Link } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Phone,
  MessageCircle,
  Mail,
  ExternalLink,
  Navigation,
  Images,
  Star,
} from 'lucide-react';
import { GARAGE_CONFIG, buildWhatsAppUrl } from '../data/garageData';

const EXACT_WORKSHOP_ADDRESS =
  '61/7E, Mahal Rd, TMC Colony, Ezhil Nagar, Thoothukudi, Tamil Nadu 628002, India';

const GOOGLE_MAPS_EMBED_URL = `https://www.google.com/maps?q=${encodeURIComponent(EXACT_WORKSHOP_ADDRESS)}&z=16&output=embed`;

const OPEN_IN_MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(EXACT_WORKSHOP_ADDRESS)}`;

const GET_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(EXACT_WORKSHOP_ADDRESS)}`;

export default function AboutContactSection() {

  return (
    <section className="bg-[#141518] text-white pt-12 sm:pt-16 lg:pt-20 pb-12 sm:pb-16 flex-1">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* About + Contact details */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
                About &amp; Contact
              </h2>
              <p className="text-base text-neutral-300 leading-relaxed mb-8">
                Serving scooter and motorcycle riders across {GARAGE_CONFIG.city}{' '}
                since {GARAGE_CONFIG.establishedYear}. Our bike mechanics focus on
                practical diagnostics, honest rupee quotes, and getting you back
                on the road safely—without unnecessary replacements.
              </p>

              {/* Quick workshop proof figures */}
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
                    Bikes &amp; scooters serviced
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
                      {GARAGE_CONFIG.addressLine2}
                      {GARAGE_CONFIG.pincode ? ` – ${GARAGE_CONFIG.pincode}` : ''}
                    </p>
                    {GARAGE_CONFIG.landmark && (
                      <p className="text-sm text-neutral-400 mt-0.5">
                        {GARAGE_CONFIG.landmark}
                      </p>
                    )}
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
                Call Workshop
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

            <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center gap-3">
              <Link
                to="/gallery"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium text-neutral-200 hover:text-white inline-flex items-center gap-2 transition-colors"
              >
                <Images className="w-4 h-4 text-[#F05A1A]" aria-hidden="true" />
                <span>Workshop Gallery</span>
              </Link>
              <Link
                to="/reviews"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium text-neutral-200 hover:text-white inline-flex items-center gap-2 transition-colors"
              >
                <Star className="w-4 h-4 text-[#F05A1A]" aria-hidden="true" />
                <span>Customer Reviews</span>
              </Link>
            </div>
          </div>

          {/* Interactive Google Map embed */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="relative w-full h-[360px] sm:h-[420px] lg:flex-1 lg:min-h-[440px] rounded-2xl overflow-hidden border border-white/10 bg-[#1E2025]">
              <iframe
                title={`${GARAGE_CONFIG.name} — ${EXACT_WORKSHOP_ADDRESS}`}
                src={GOOGLE_MAPS_EMBED_URL}
                className="w-full h-full border-0"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-neutral-400">
                {EXACT_WORKSHOP_ADDRESS}
              </p>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href={OPEN_IN_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  Open in Google Maps
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href={GET_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-200 hover:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-4 h-4 text-[#F05A1A]" aria-hidden="true" />
                  Get Directions
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
