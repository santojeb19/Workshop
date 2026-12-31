import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  ShieldCheck,
  IndianRupee,
  ArrowRight,
  Wrench,
  Images,
  Star,
} from 'lucide-react';
import { GARAGE_CONFIG, HERO_IMAGE, type ServiceId } from '../data/garageData';
import { useWorkshopSettings } from '../context/WorkshopContext';
import HomeShowcase from './HomeShowcase';

interface HeroSectionProps {
  onBookService?: (serviceId: ServiceId) => void;
}

const HIGHLIGHTS = [
  {
    icon: Clock,
    title: 'Fast Same-Day Service',
    description:
      'Most oil changes, brake jobs, and periodic bike services are completed and road-tested the same day.',
  },
  {
    icon: ShieldCheck,
    title: 'Genuine OEM Parts',
    description:
      'We fit authentic filters, 4T oils, brake pads, and batteries—and return your replaced parts for full transparency.',
  },
  {
    icon: IndianRupee,
    title: 'Fair Upfront Prices',
    description:
      'Clear rupee estimates before we pick up a wrench. No surprise add-ons or showroom markups.',
  },
];

export default function HeroSection({ onBookService }: HeroSectionProps) {
  const [imageError, setImageError] = useState(false);
  const navigate = useNavigate();
  const settings = useWorkshopSettings();

  const handleBookService = (serviceId: ServiceId) => {
    if (onBookService) {
      onBookService(serviceId);
    } else {
      navigate('/book');
    }
  };

  return (
    <section className="bg-[#141518] flex-1 flex flex-col">
      {/* Hero viewport band */}
      <div className="relative overflow-hidden flex-1 min-h-[480px] sm:min-h-[540px] lg:min-h-[580px] flex items-center">
        {/* Background workshop photo with CSS fallback */}
        {!imageError ? (
          <img
            src={HERO_IMAGE}
            alt="Motorcycles raised on hydraulic lifts inside Pearl City Bike Care workshop in Thoothukudi"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#24272D] via-[#181A1E] to-[#111214] flex items-center justify-end pr-16"
          >
            <Wrench className="w-48 h-48 text-white/5" />
          </div>
        )}

        {/* Measured contrast scrim for crisp readability across all devices */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#111214]/95 via-[#111214]/82 to-[#111214]/45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#111214]/85 via-transparent to-[#111214]/35"
        />

        {/* Hero copy */}
        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-sm sm:text-base font-medium text-[#F5A07A] tracking-wide mb-4">
              {settings.city}, {settings.state}
              <span aria-hidden="true" className="mx-2 text-neutral-500">
                ·
              </span>
              Two-Wheeler &amp; Motorcycle Specialists
            </p>

            <h1
              className="font-display font-extrabold text-white tracking-tight leading-[1.08] mb-5"
              style={{
                fontSize: 'clamp(2.25rem, 5vw, 3.75rem)',
                textWrap: 'balance',
              }}
            >
              Reliable bike service you can trust.
            </h1>

            <p className="text-base sm:text-lg text-neutral-200 leading-relaxed max-w-xl mb-8">
              {settings.heroPitch}
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <Link
                to="/book"
                className="min-h-[52px] px-7 py-3.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                Book a Service
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </Link>

              <Link
                to="/estimate"
                className="min-h-[52px] px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-base font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap"
              >
                Check Price Estimate
              </Link>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-neutral-300">
              <span>Mon–Sat: 8:30 AM – 8:00 PM</span>
              <span aria-hidden="true" className="text-neutral-600 hidden sm:inline">
                ·
              </span>
              <span>Sun: 9:30 AM – 2:00 PM</span>
              <span aria-hidden="true" className="text-neutral-600 hidden sm:inline">
                ·
              </span>
              <span className="font-mono tabular-nums text-neutral-200">
                {settings.phoneDisplay}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Highlights strip immediately beneath hero */}
      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x md:divide-neutral-200">
            {HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`flex items-start gap-4 ${idx === 0
                    ? 'md:pr-8'
                    : idx === 1
                      ? 'md:px-8'
                      : 'md:pl-8'
                    }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-[#F05A1A]/10 text-[#D84B10] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#141518] mb-1">
                      {item.title}
                    </h2>
                    <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 pt-6 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-neutral-600">
              See our bike bays in action or read verified feedback from {GARAGE_CONFIG.city} riders.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/gallery"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F7F7F5] hover:bg-neutral-200/70 border border-neutral-200 text-sm font-semibold text-[#141518] inline-flex items-center gap-2 transition-colors"
              >
                <Images className="w-4 h-4 text-[#F05A1A]" aria-hidden="true" />
                <span>Workshop Gallery</span>
              </Link>
              <Link
                to="/reviews"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F7F7F5] hover:bg-neutral-200/70 border border-neutral-200 text-sm font-semibold text-[#141518] inline-flex items-center gap-2 transition-colors"
              >
                <Star className="w-4 h-4 text-[#F05A1A]" aria-hidden="true" />
                <span>Customer Reviews</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <HomeShowcase onBookService={handleBookService} />
    </section>
  );
}
