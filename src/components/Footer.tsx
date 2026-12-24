import { NavLink } from 'react-router-dom';
import { Mail, MapPin, MessageCircle, Phone, Share2 } from 'lucide-react';
import { GARAGE_CONFIG, buildWhatsAppUrl } from '../data/garageData';

const FOOTER_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services', end: false },
  { to: '/estimate', label: 'Estimate', end: false },
  { to: '/book', label: 'Book', end: false },
  { to: '/track', label: 'Track', end: false },
  { to: '/enquiry', label: 'Enquiry', end: false },
  { to: '/gallery', label: 'Gallery', end: false },
  { to: '/reviews', label: 'Reviews', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

const MAPS_SEARCH_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${GARAGE_CONFIG.addressLine1}, ${GARAGE_CONFIG.addressLine2}`
)}`;

export default function Footer() {
  const shareText = encodeURIComponent(
    `${GARAGE_CONFIG.name} — Reliable bike & scooter repair in ${GARAGE_CONFIG.city}`
  );
  const shareUrl =
    typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : '';

  return (
    <footer className="bg-[#111214] border-t border-white/10 text-sm text-neutral-400">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-24 md:pb-10 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
          <div className="md:col-span-5">
            <p className="font-display text-lg font-extrabold text-white mb-2">
              {GARAGE_CONFIG.name}
            </p>
            <p className="text-neutral-400 leading-relaxed mb-4">
              {GARAGE_CONFIG.tagline} in {GARAGE_CONFIG.city},{' '}
              {GARAGE_CONFIG.state}. Honest diagnostics, genuine OEM parts, and
              same-day service.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp Pearl City Bike Care"
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#1F7A4D] border border-white/10 text-neutral-300 hover:text-white inline-flex items-center justify-center transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={`mailto:${GARAGE_CONFIG.email}`}
                aria-label="Email Pearl City Bike Care"
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#F05A1A] border border-white/10 text-neutral-300 hover:text-white inline-flex items-center justify-center transition-colors"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={`tel:${GARAGE_CONFIG.phoneHref}`}
                aria-label="Call Pearl City Bike Care"
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#F05A1A] border border-white/10 text-neutral-300 hover:text-white inline-flex items-center justify-center transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={MAPS_SEARCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open workshop location on Google Maps"
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#F05A1A] border border-white/10 text-neutral-300 hover:text-white inline-flex items-center justify-center transition-colors"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}&quote=${shareText}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share on Facebook"
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#F05A1A] border border-white/10 text-neutral-300 hover:text-white inline-flex items-center justify-center transition-colors"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="md:col-span-4">
            <p className="font-display text-sm font-bold text-white uppercase tracking-wider mb-3">
              Workshop Address
            </p>
            <p className="text-neutral-300 leading-relaxed">
              {GARAGE_CONFIG.addressLine1}, {GARAGE_CONFIG.addressLine2}
            </p>
            <p className="mt-2">
              <a
                href={`mailto:${GARAGE_CONFIG.email}`}
                className="text-neutral-300 hover:text-[#F5A07A] transition-colors"
              >
                {GARAGE_CONFIG.email}
              </a>
            </p>
            <p className="mt-1 font-mono text-neutral-300">
              {GARAGE_CONFIG.phoneDisplay}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="font-display text-sm font-bold text-white uppercase tracking-wider mb-3">
              Workshop Hours
            </p>
            <ul className="space-y-1.5 text-neutral-300">
              {GARAGE_CONFIG.hours.map((row) => (
                <li key={row.label}>
                  <span className="font-medium text-white">{row.label}:</span>{' '}
                  {row.time}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p>
            © {new Date().getFullYear()} {GARAGE_CONFIG.name}. All rights
            reserved.
          </p>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            {FOOTER_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `transition-colors ${
                    isActive ? 'text-white font-semibold' : 'hover:text-white'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
